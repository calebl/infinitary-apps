
import {readFileSync,writeFileSync} from "node:fs"; import {spawnSync} from "node:child_process";
const S="scripts/phone-daily.ts",W=".github/workflows/phone-daily.yml",U="tests/phone-daily.test.ts",I="tests/phone-daily.integration.test.ts";
const run=(...f)=>{const r=spawnSync("pnpm",["exec","vitest","run","--retry=0",...f],{encoding:"utf8",env:{...process.env,NO_COLOR:"1"}});return {ok:r.status===0,out:r.stdout+r.stderr}};
let bad=0; const B=[
["a first failure counts as a break",S,"now.filter((part) => before.has(part))","[...now]",U],
["only two attempts",S,"LAST_ATTEMPT = 3","LAST_ATTEMPT = 2",U],
["an unfinished run counts as a pass",S,"if (!whole) return","if (false) return",U],
["the source line reads as the gate's words",S,"/^Error: The phone gate failed: ([^;]+)/","/The phone gate failed: ([^;]+)/",U],
["passed parts are named after a cut-off",S,"!passed.has(pass)","true",U],
["a log with no part names nothing",S,"open.length ? open :","true ? open :",U],
["the run starts at 4",W,'"7 3 * * *"','"7 4 * * *"',U],
["the run takes the release queue",W,"      source_commit: ${{ github.sha }}","      source_commit: ${{ github.sha }}\n      release: true",U],
["a skipped day asks for a reading",W,"always() && needs.choose.outputs.run != 'false'","always()",U],
["a release waits on the daily run",".github/workflows/ios-release.yml","# INF-64 piece 3","# phone-daily.yml\n# INF-64 piece 3",U],
["a release's run is ignored",S,"if (released) return","if (false) return",I],
["an unread change skips",S,"changed.length ? { run: true","false ? { run: true",I],
["a failed run counts as a full pass",S,'passed: whole && dealt.every(({ job }) => job.conclusion === "success")',"passed: whole",I],
["a cancelled job counts as failed",S,'job.conclusion === "timed_out"','job.conclusion === "cancelled"',I],
["every change counts as a phone change",S,"phone: phoneInputs(`${commit}^`, commit!).length > 0","phone: true",I],
["a job name leads with no trigger",W,"· Choose whether the phone parts run","- Choose whether the phone parts run","tests/ci-job-names.test.ts"],
["the write-token job leaves hosted Linux",".github/workflows/phone-daily-result.yml","runs-on: ubuntu-24.04","runs-on: ${{ vars.LINUX_RUNNER || 'ubuntu-24.04' }}","tests/release-workflows-runners.test.ts"],
];
for(const [name,file,from,to,test] of B){const was=readFileSync(file,"utf8"); if(was.split(from).length!==2){console.log("CANNOT BREAK "+name);bad++;continue}
 writeFileSync(file,was.replace(from,()=>to)); const r=run(test); writeFileSync(file,was);
 console.log((r.ok?"NOT CAUGHT ":"caught ")+name+": "+(r.out.split("\n").filter(l=>/^\s*(FAIL|AssertionError|Error:)/.test(l)).slice(0,2).map(l=>l.trim().slice(0,220)).join(" | "))); if(r.ok)bad++;}
let passes=0; for(let i=0;i<10;i++){const r=run(U,I); if(r.ok)passes++; else console.log(r.out.slice(-3000));} console.log("whole: "+passes+" of 10 rounds passed");
const l=run("tests/ci-job-names.test.ts","tests/release-workflows-runners.test.ts","tests/workflow-hygiene.test.ts","tests/release-workflows-main-check.test.ts","tests/phone-pool-isolation.test.ts","tests/phone-ci.test.ts"); console.log("workflow lists: "+(l.ok?"passed":l.out.slice(-4000)));
process.exit(bad||passes<10||!l.ok?1:0);
