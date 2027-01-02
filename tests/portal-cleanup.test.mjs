import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('cleanup keeps recommendations, removes obsolete reads and writes, and preserves stored data',()=>{
 const home=read('js/home-engagement.js'),dashboard=read('js/learning-dashboard.mjs');
 assert.equal((home.match(/\.from\(/g)||[]).length,0);assert.match(home,/rpc\("portal_practice_round_daily"\)/);
 assert.doesNotMatch(home,/personal_tasks|daily_task_checks|\.insert\(|\.upsert\(|\.delete\(/);
 assert.doesNotMatch(dashboard,/fetchLearningGoal|saveLearningGoal|localStorage|오늘의 학습 목표/);
 assert.match(dashboard,/const solveTypeCards=/);
 assert.match(read('js/coding.js'),/const autoLanguage=q=>\["python","c","java","sql"\]/);
 const migration=read('supabase/migrations/20261130215121_mark_legacy_auto_judge_drafts_archived.sql');
 assert.doesNotMatch(migration,/\b(?:delete from|drop table|truncate)\b/i);
 assert.match(migration,/split_part\(question_id,'-',1\) in \('JAVA','C','PY','SQL'\)/);
 assert.match(read('_config.yml'),/data\/coding-sql-source\.mjs/);
 assert.match(read('_config.yml'),/js\/portal-navigation-model\.mjs/);
});
test('version drift check and generated shell must pass',()=>{
 execFileSync(process.execPath,['scripts/asset-versioning.mjs'],{cwd:new URL('../',import.meta.url)});
 execFileSync(process.execPath,['scripts/build-portal-shell.mjs','--check'],{cwd:new URL('../',import.meta.url)});
});
