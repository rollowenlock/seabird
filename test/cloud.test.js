import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloud,fingerprint} from '../dist/cloud.js';
test('cloud dirty state ignores JSON key ordering but preserves ordered deliverables',()=>{
  assert.equal(fingerprint({a:1,b:[{z:2,x:3}]}),fingerprint({b:[{x:3,z:2}],a:1}));
  assert.notEqual(fingerprint([1,2]),fingerprint([2,1]));
});
const settings={url:'https://example.supabase.co',key:'sb_publishable_test',schema:'seabird'};
test('sessions survive reload, normalise expires_in and never store passwords',async()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const user={id:'a',email:'a@example.test'};
  const request=async url=>Response.json(url.endsWith('/user')?user:{user,access_token:'access',refresh_token:'refresh',expires_in:3600});
  const first=createCloud(settings,request,storage);await first.signIn(user.email,'secret-password');
  assert.ok(![...values.values()].join('').includes('secret-password'));
  const next=createCloud(settings,request,storage);assert.equal((await next.restore()).id,'a');
  await next.signOut();assert.equal(values.size,0);assert.equal(next.user,null);
});
test('Google OAuth uses PKCE and consumes the verifier only once',async()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const calls=[],user={id:'google-user',email:'person@example.test'},cloud=createCloud(settings,async(url,options)=>{calls.push({url,options});return Response.json(url.endsWith('/user')?user:{access_token:'access',refresh_token:'refresh',expires_in:3600,provider_token:'do-not-store'});},storage);
  const redirect='https://seabird.cookham.co.nz/';
  const authorize=new URL(await cloud.googleAuthorizeUrl(redirect));
  assert.equal(authorize.origin,'https://example.supabase.co');
  assert.equal(authorize.pathname,'/auth/v1/authorize');
  assert.equal(authorize.searchParams.get('provider'),'google');
  assert.equal(authorize.searchParams.get('redirect_to'),redirect);
  assert.equal(authorize.searchParams.get('code_challenge_method'),'s256');
  assert.match(authorize.searchParams.get('code_challenge'),/^[A-Za-z0-9_-]{43}$/);
  const pending=JSON.parse([...values.values()][0]);
  assert.ok(!authorize.href.includes(pending.verifier));
  assert.equal(await cloud.consumeOAuthCode('test-code'),true);
  assert.deepEqual(JSON.parse(calls[0].options.body),{auth_code:'test-code',code_verifier:pending.verifier});
  assert.match(calls[0].url,/grant_type=pkce$/);
  assert.equal(cloud.user.email,user.email);
  assert.match(calls[1].url,/\/auth\/v1\/user$/);
  assert.equal(calls[1].options.headers.Authorization,'Bearer access');
  assert.ok(![...values.values()].join('').includes('do-not-store'));
  assert.ok(![...values.values()].join('').includes(pending.verifier));
  await assert.rejects(cloud.consumeOAuthCode('replayed'),/matched/);
});
test('parallel requests share a single refresh and public links never send a user token',async()=>{
  let refreshes=0;const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,options});
    if(url.includes('grant_type=password'))return Response.json({user:{id:'a'},access_token:'old',refresh_token:'r',expires_at:1});
    if(url.includes('refresh_token')){refreshes++;await new Promise(r=>setTimeout(r,10));return Response.json({user:{id:'a'},access_token:'new',refresh_token:'r2',expires_in:3600});}
    return Response.json([]);
  });
  await cloud.signIn('a','b');await Promise.all([cloud.listProjects(),cloud.listProjects()]);assert.equal(refreshes,1);
  await cloud.read('token');assert.equal(calls.at(-1).options.headers.Authorization,undefined);
});
test('project writes are schema scoped and reject a stale revision',async()=>{
  const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,...options});
    return Response.json(url.includes('/auth/')?{user:{id:'a',email:'a@example.com'},access_token:'test',expires_at:Date.now()/1000+3600}:[]);
  });
  await cloud.signIn('a@example.com','password');
  await assert.rejects(cloud.saveProject({id:'project-a',title:'Test'},3),/changed/);
  assert.match(calls[1].url,/projects\?id=eq.project-a&revision=eq.3$/);
  assert.equal(calls[1].headers['Content-Profile'],'seabird');
  assert.deepEqual(JSON.parse(calls[1].body),{project:{id:'project-a',title:'Test'}});
});
test('new project rows carry the signed-in owner and stable project ID',async()=>{
  const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,...options});
    if(url.includes('/auth/'))return Response.json({user:{id:'owner-a'},access_token:'test',expires_at:Date.now()/1000+3600});
    return Response.json([{id:'project-a',project:{id:'project-a'},revision:1}]);
  });
  await cloud.signIn('a@example.com','password');const row=await cloud.saveProject({id:'project-a'},null);
  assert.equal(row.revision,1);assert.match(calls[1].url,/rest\/v1\/projects$/);
  assert.deepEqual(JSON.parse(calls[1].body),{user_id:'owner-a',id:'project-a',project:{id:'project-a'}});
});
test('project deletion uses the owner-checked revision RPC',async()=>{
  const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,...options});
    if(url.includes('/auth/'))return Response.json({user:{id:'owner-a'},access_token:'test',expires_at:Date.now()/1000+3600});
    return Response.json({ok:true,project_id:'project-a'});
  });
  await cloud.signIn('a@example.com','password');await cloud.deleteProject('project-a',7);
  assert.match(calls[1].url,/rest\/v1\/rpc\/delete_project_record$/);assert.equal(calls[1].method,'POST');
  assert.deepEqual(JSON.parse(calls[1].body),{project_id:'project-a',expected_revision:7});
});
test('cloud deletion targets own app membership only',async()=>{
  const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,...options});
    return Response.json(url.includes('/auth/')?{user:{id:'own-id'},access_token:'test',expires_at:Date.now()/1000+3600}:[]);
  });
  await cloud.signIn('a@example.com','password');await cloud.remove();
  assert.match(calls[1].url,/rest\/v1\/profiles\?user_id=eq.own-id$/);
  assert.equal(calls[1].method,'DELETE');
});
test('organisation settings stay in the profile and logo storage is account scoped',async()=>{
  const calls=[];
  const cloud=createCloud(settings,async(url,options)=>{
    calls.push({url,...options});
    if(url.includes('/auth/'))return Response.json({user:{id:'owner-a'},access_token:'test',expires_at:Date.now()/1000+3600});
    if(url.includes('/storage/'))return Response.json({Key:'owner-a/logo'});
    return Response.json([{display_name:'Northlight Films',organisation_type:'studio',work_types:['Motion design'],logo_path:'owner-a/logo',updated_at:'2026-10-30T00:00:00Z'}]);
  });
  await cloud.signIn('a@example.com','password');
  const saved=await cloud.saveProfile({display_name:'Northlight Films',organisation_type:'studio',work_types:['Motion design'],logo_path:null});
  assert.equal(saved.display_name,'Northlight Films');assert.match(calls[1].url,/profiles\?user_id=eq.owner-a$/);assert.equal(calls[1].method,'PATCH');
  const logo=new Blob(['logo'],{type:'image/png'});assert.equal(await cloud.uploadLogo(logo),'owner-a/logo');
  assert.match(calls[2].url,/storage\/v1\/object\/seabird-branding\/owner-a\/logo$/);assert.equal(calls[2].headers['x-upsert'],'true');
  assert.equal(cloud.logoUrl('owner-a/logo','v1'),'https://example.supabase.co/storage/v1/object/public/seabird-branding/owner-a/logo?v=v1');
  await cloud.removeLogo('owner-a/logo');assert.equal(calls[3].method,'DELETE');assert.match(calls[3].url,/storage\/v1\/object\/seabird-branding$/);assert.deepEqual(JSON.parse(calls[3].body),{prefixes:['owner-a/logo']});
  await assert.rejects(cloud.uploadLogo(new Blob(['x'],{type:'image/svg+xml'})),/PNG, JPEG or WebP/);
});

test('onboarding preferences are profile-owned and fetched with completion state',async()=>{
  const calls=[];
  const profile={display_name:'River Studio',organisation_type:'other',provider_label:'Collective',work_types:['Sound design'],project_defaults:{currency:'AUD',makingStageName:'Production'},onboarding_completed_at:'2026-10-30T10:00:00Z'};
  const cloud=createCloud(settings,async(url,options)=>{calls.push({url,...options});if(url.includes('/auth/'))return Response.json({user:{id:'owner-a'},access_token:'test',expires_at:Date.now()/1000+3600});return Response.json([profile]);});
  await cloud.signIn('a@example.com','password');assert.deepEqual(await cloud.profile(),profile);
  assert.match(calls[1].url,/provider_label/);assert.match(calls[1].url,/project_defaults/);assert.match(calls[1].url,/onboarding_completed_at/);
  await cloud.saveProfile(profile);assert.deepEqual(JSON.parse(calls[2].body),profile);
});
