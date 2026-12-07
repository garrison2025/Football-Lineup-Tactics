import test from "node:test";
import assert from "node:assert/strict";
import {SOCIAL_BAR,socialBarForBuild,verifySocialBar} from "../scripts/social-bar.mjs";
test("native Social Bar is exact, once, at end of body only in Cloudflare production",()=>{
 const prod={mode:"production"},env={CF_PAGES:"1",CF_PAGES_BRANCH:"main"};
 assert.equal(socialBarForBuild(prod,true,env),SOCIAL_BAR);
 for(const [r,s,e] of [[prod,false,env],[{mode:"preview"},true,env],[prod,true,{}],[prod,true,{...env,CF_PAGES_BRANCH:"feature"}]])assert.equal(socialBarForBuild(r,s,e),"");
 const html="<html><body>"+SOCIAL_BAR+"</body></html>";assert.doesNotThrow(()=>verifySocialBar(html,true));assert.throws(()=>verifySocialBar(html,false));assert.throws(()=>verifySocialBar("<html><body>"+SOCIAL_BAR+SOCIAL_BAR+"</body></html>",true));assert.throws(()=>verifySocialBar("<body>"+SOCIAL_BAR+"<p></p></body></html>",true));
});
