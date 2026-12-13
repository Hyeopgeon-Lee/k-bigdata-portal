#!/usr/bin/env python3
"""Fetch the official KOPO lunch table; reject mismatched or malformed weeks."""
import argparse, datetime as dt, json, os, re, sys, time, urllib.request
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup
URL = "https://www.kopo.ac.kr/kangseo/content.do?menu=262"
DAYS = ["월요일","화요일","수요일","목요일","금요일","토요일","일요일"]
def split_menu(raw):
    match=re.search(r"(?:알러지|알레르기)\s*유발\s*[:：]",raw)
    allergy=" ".join(raw[match.end():].split()) if match else ""
    if match: raw=raw[:match.start()]
    items=[]; current=[]; depth=0
    for char in raw:
        if char in "(（": depth+=1
        elif char in ")）": depth=max(0,depth-1)
        if char in ",，\n" and depth==0:
            item=" ".join("".join(current).split())
            if item: items.append(item)
            current=[]
        else: current.append(char)
    item=" ".join("".join(current).split())
    if item: items.append(item)
    items=[x for x in items if x not in ("-","–","미운영","없음","미등록","휴무")]
    if len(items)>30 or any(len(x)>300 for x in items) or len(allergy)>1500:
        raise ValueError("invalid dish or allergy text")
    return items,allergy
def parse(html, monday):
    soup = BeautifulSoup(html, "html.parser")
    week = soup.select_one(".meal_box .week_move .week")
    table = soup.select_one(".meal_box table.tbl_table.menu")
    if not week or not table: raise ValueError("meal structure missing")
    raw = str(week)
    dates = re.findall(r"getDay\(['\"](\d{8})['\"]\)", raw)
    if not dates:
        dates = [s.replace("-","") for s in re.findall(r"\b\d{4}-\d{2}-\d{2}\b", week.get_text(" ", strip=True))]
    if dates != [monday.strftime("%Y%m%d"),(monday+dt.timedelta(days=6)).strftime("%Y%m%d")]:
        raise ValueError("source week mismatch")
    if [c.get_text(strip=True) for c in table.select("thead th")] != ["구분","조식","중식","석식"]:
        raise ValueError("unexpected table header")
    rows = table.select("tbody > tr")
    result = {d: ([], '') for d in DAYS}
    seen = set()
    for row in rows:
        cells = row.find_all(["th","td"],recursive=False)
        if len(cells)!=4: raise ValueError("invalid row width")
        label = cells[0].get_text(" ",strip=True)
        matches = [d for d in DAYS if d in label]
        if len(matches)!=1 or matches[0] in seen: raise ValueError("invalid weekday")
        day=matches[0]; seen.add(day)
        expected=(monday+dt.timedelta(days=DAYS.index(day))).isoformat()
        if expected not in label: raise ValueError('row date mismatch')
        for br in cells[2].find_all('br'): br.replace_with('\n')
        result[day]=split_menu(cells[2].get_text(' ',strip=False))
    if rows and not set(DAYS[:5]).issubset(seen): raise ValueError("incomplete weekdays")
    return [{"date":(monday+dt.timedelta(days=i)).isoformat(),"items":result[d][0],"allergy":result[d][1]} for i,d in enumerate(DAYS[:5])]
def request(url, payload=None, key=None):
    headers={"User-Agent":"KBigDataLunch/1.0 (campus meal information)","Accept":"text/html,application/json"}
    if key: headers.update({"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    req=urllib.request.Request(url,data=json.dumps(payload).encode() if payload is not None else None,headers=headers)
    with urllib.request.urlopen(req,timeout=20) as response:
        return response.read(2_000_001)
def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--dry-run",action="store_true"); args=ap.parse_args()
    today=dt.datetime.now(ZoneInfo("Asia/Seoul")).date(); monday=today-dt.timedelta(days=today.weekday())
    endpoint=os.environ.get("SUPABASE_URL","").rstrip("/"); key=os.environ.get("SUPABASE_SERVICE_ROLE_KEY","")
    if not args.dry_run and not(endpoint and key): raise SystemExit("missing batch credentials")
    try:
        for attempt in range(3):
            try:
                raw=request(URL+'&day='+monday.strftime('%Y%m%d'))
                if len(raw)>2_000_000: raise ValueError("response too large")
                days=parse(raw,monday); break
            except Exception:
                if attempt==2: raise
                time.sleep(2**attempt)
        if args.dry_run: print(json.dumps(days,ensure_ascii=False)); return
        response=request(endpoint+"/rest/v1/rpc/lunch_sync",{"p_week":monday.isoformat(),"p_days":days},key)
        print(response.decode())
    except Exception as exc:
        # Log exception type only; never print headers or credentials.
        if not args.dry_run:
            try: request(endpoint+"/rest/v1/rpc/lunch_sync_error",{"p_detail":type(exc).__name__},key)
            except Exception: pass
        raise SystemExit("Lunch synchronization failed: "+type(exc).__name__)
if __name__=="__main__": main()
