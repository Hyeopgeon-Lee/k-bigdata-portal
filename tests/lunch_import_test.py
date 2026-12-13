import datetime as dt, importlib.util, pathlib, unittest
path=pathlib.Path(__file__).resolve().parents[1]/"scripts/fetch-lunch.py"
spec=importlib.util.spec_from_file_location("lunch_import",path)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
MON=dt.date(2026,12,7)
def page(rows):
    return '<div class="meal_box"><div class="week_move"><span class="week"><script>document.write(getDay(\'20261207\'));</script>2026-12-07 ~ <script>document.write(getDay(\'20261213\'));</script>2026-12-13</span></div><table class="tbl_table menu"><thead><tr><th>구분</th><th>조식</th><th>중식</th><th>석식</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
def row(i,food):
    date=(MON+dt.timedelta(days=i)).isoformat()
    return '<tr><td><script>document.write(getDay2(\''+date+' 00:00:00.0\'));</script>'+date+'<br>'+mod.DAYS[i]+'</td><td></td><td><span>'+food+'</span></td><td></td></tr>'
class TestLunch(unittest.TestCase):
    def test_real_markup_pattern(self):
        text="백미밥\n, 김치콩나물국\n, 삼겹구이(칠레산)\n, 계란찜\n, 상추겉절이\n, 김치(배추,고춧가루 국산)\n, 알러지유발: 된장찌개(콩단백),삼겹살,계란찜"
        days=mod.parse(page(''.join(row(i,text) for i in range(5))),MON)
        self.assertEqual(len(days[0]["items"]),6)
        self.assertEqual(days[0]["items"][-1],"김치(배추,고춧가루 국산)")
        self.assertEqual(days[0]["allergy"],"된장찌개(콩단백),삼겹살,계란찜")
    def test_empty_week(self):
        self.assertEqual(len(mod.parse(page(""),MON)),5)
        self.assertTrue(all(not d["items"] for d in mod.parse(page(""),MON)))
    def test_wrong_week(self):
        with self.assertRaises(ValueError):mod.parse(page(""),MON+dt.timedelta(days=7))
    def test_incomplete_and_mismatched_rows(self):
        with self.assertRaises(ValueError):mod.parse(page(row(0,"쌀밥")),MON)
        with self.assertRaises(ValueError):mod.parse(page(''.join(row(i,"쌀밥").replace("2026-12-07<br>","2026-12-06<br>") for i in range(5))),MON)
    def test_blank_cells(self):
        self.assertEqual(mod.parse(page(''.join(row(i,"-") for i in range(5))),MON)[0]["items"],[])
if __name__=="__main__":unittest.main()
