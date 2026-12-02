#!/usr/bin/env python3
"""Fail on personal-data/credential patterns without printing matched values."""
from __future__ import annotations
import argparse
import re
import subprocess
from pathlib import Path

EMAIL = re.compile(r"(?i)(?<![\w.+-])[a-z0-9][a-z0-9._%+-]{0,100}@[a-z0-9](?:[a-z0-9-]*\.)+[a-z]{2,24}\b")
PHONE = re.compile(r"(?<![\w])(?:\+82[- .]?|0)1[016789][- .]?\d{3,4}[- .]?\d{4}(?![\w])")
RRN = re.compile(r"(?<![\w])\d{6}-[1-8]\d{6}(?![\w])")
STUDENT = re.compile(r"""(?i)\b(?:student_no|student_id|student_number|studentNo|학번)["']?\s*[:=]\s*["']?\d{5,14}\b""")
SECRET = re.compile(r"(?<![\w-])(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sb_secret_[A-Za-z0-9_-]{12,}|re_[A-Za-z0-9]{7,}_[A-Za-z0-9]{12,}|(?:sk-proj-|sk-)[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|AKIA[A-Z0-9]{16}|ASIA[A-Z0-9]{16}|xox[baprs]-[A-Za-z0-9-]{15,}|ntn_[A-Za-z0-9]{35,}|ya29\.[A-Za-z0-9._-]{30,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----)")
DB_URL = re.compile(r"(?i)\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^\s\"'<>]*:[^\s\"'<>]+@")
FORBIDDEN = re.compile(r"(?i)(?:^|/)(?:\.env(?:\.[^/]+)?|[^/]+\.(?:csv|xlsx?|sqlite3?|db|dump|bak|pem|p12|pfx|key|log))$")
TEXT_SUFFIX = {'.js','.mjs','.ts','.html','.css','.sql','.md','.json','.yml','.yaml','.py','.gs','.java','.txt','.svg','.toml','.sh','.xml','.ini','.cfg','.conf'}
def email_allowed(value: str, path: str) -> bool:
    user,domain=value.lower().rsplit('@',1)
    if domain in {'example.com','example.org','example.net'} or domain.endswith(('.test','.example','.invalid')): return True
    if value.lower()=='noreply@noreply.k-bigdata.kr': return True
    if path.startswith('tests/') and (domain=='kopo.ac.kr' or domain.endswith('.kopo.ac.kr')) and user.startswith('privacy-fixture-'): return True
    # URL userinfo in the explicit malformed-URL regression is not a mailbox.
    if path=='tests/ready-notion-oauth.test.mjs' and domain=='notion.so' and user=='pass': return True
    return False

def issues(path: str, source: str):
    for rule,pattern in [('email',EMAIL),('phone',PHONE),('resident-id',RRN),('student-id',STUDENT),('secret',SECRET),('database-credential',DB_URL)]:
        for m in pattern.finditer(source):
            v=m.group()
            if rule=='email' and email_allowed(v,path): continue
            if rule=='phone' and re.sub(r'\D','',v) in {'01012345678','01011112222','01000000000'}: continue
            if rule=='student-id' and path.startswith('tests/') and re.search(r'\b9\d{4,13}\b',v): continue
            yield (rule,source.count('\n',0,m.start())+1)

def tracked_files(root: Path):
    result=subprocess.check_output(['git','ls-files','-z','--cached','--others','--exclude-standard'],cwd=root)
    return sorted(set(x.decode('utf-8','surrogateescape') for x in result.split(b'\0') if x))

def main():
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--staged',action='store_true',help='Inspect staged Git snapshot, not working tree')
    args=p.parse_args();root=args.root.resolve();findings=[];scanned=0
    files=tracked_files(root) if not args.staged else subprocess.check_output(['git','ls-files','-z','--cached'],cwd=root).decode().strip('\0').split('\0')
    for path in files:
        if FORBIDDEN.search(path) and not path.endswith('.env.example'):
            findings.append((path,'sensitive-file',0));continue
        if Path(path).suffix.lower() not in TEXT_SUFFIX and Path(path).name not in {'CNAME','.gitignore','Dockerfile'}:continue
        if args.staged:
            r=subprocess.run(['git','show',':'+path],cwd=root,capture_output=True)
            if r.returncode:continue
            data=r.stdout
        else:
            try:data=(root/path).read_bytes()
            except FileNotFoundError:continue
        if b'\0' in data[:8192]:continue
        try:source=data.decode('utf-8')
        except UnicodeDecodeError: findings.append((path,'unreadable-text',0));continue
        scanned+=1
        findings.extend((path,rule,line) for rule,line in issues(path,source))
    for path,rule,line in sorted(set(findings)):
        safe=EMAIL.sub('[email]',path);safe=PHONE.sub('[phone]',safe);safe=RRN.sub('[resident-id]',safe)
        print(f'{safe}:{line}: {rule} (value omitted)')
    print(f'Privacy guard: {scanned} text files checked; {len(set(findings))} findings.')
    return int(bool(findings))
if __name__=='__main__':raise SystemExit(main())
