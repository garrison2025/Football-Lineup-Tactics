// Owner-supplied Adsterra Social Bar. Do not execute in local/preview or browser QA builds.
export const SOCIAL_BAR='<script data-cfasync="false" src="https://bauval.org/14/7d8ebb8104607a0e9eb5a8dd9d370f61"></script>';
export function socialBarForBuild(release,singleSite,env=process.env){return singleSite&&release.mode==="production"&&env.CF_PAGES==="1"&&env.CF_PAGES_BRANCH==="main"?SOCIAL_BAR:"";}
export function verifySocialBar(html,expected){const n=html.split(SOCIAL_BAR).length-1;if(expected?(n!==1||!html.endsWith(SOCIAL_BAR+"</body></html>")):n!==0)throw Error("Social Bar placement or count mismatch");}
