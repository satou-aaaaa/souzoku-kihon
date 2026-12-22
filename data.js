// 相続のきほんの問題を作る（ブラウザと node の両方で使う）。
// 中身は、民法 第五編 相続（下の SRC。e-Gov 法令検索で 2026-11-17 に読んだ。2026-06-24 施行の版）に書いてあることだけ。
// 1問は、家族の場面を見て、民法どおりの答え（だれが相続人か・法定相続分・放棄の期限・遺留分）を選ぶ。正解したら2段目「これは、どの決まり？」を選ぶ。
// 相続税の額・控除など税の数字、登記などの手続きの細かいところ、ひとりひとりの相談は答えにしない。
// 人の名前・財産の額は作り話。乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const LAW = "https://laws.e-gov.go.jp/law/129AC0000000089";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    m886: ["民法 第886条（相続に関する胎児の権利能力）", LAW],
    m887: ["民法 第887条（子及びその代襲者等の相続権）", LAW],
    m889: ["民法 第889条（直系尊属及び兄弟姉妹の相続権）", LAW],
    m890: ["民法 第890条（配偶者の相続権）", LAW],
    m900: ["民法 第900条（法定相続分）", LAW],
    m901: ["民法 第901条（代襲相続人の相続分）", LAW],
    m915: ["民法 第915条（相続の承認又は放棄をすべき期間）", LAW],
    m921: ["民法 第921条（法定単純承認）", LAW],
    m923: ["民法 第923条（共同相続人の限定承認）", LAW],
    m938: ["民法 第938条（相続の放棄の方式）", LAW],
    m939: ["民法 第939条（相続の放棄の効力）", LAW],
    m961: ["民法 第961条（遺言能力）", LAW],
    m968: ["民法 第968条（自筆証書遺言）", LAW],
    m1023: ["民法 第1023条（前の遺言と後の遺言との抵触等）", LAW],
    m1042: ["民法 第1042条（遺留分の帰属及びその割合）", LAW],
    m1048: ["民法 第1048条（遺留分侵害額請求権の期間の制限）", LAW],
  };

  // 2段目「これは、どの決まり？」の5つ
  const GROUPS = {
    dare: { name: "だれが相続人？", sub: "配偶者と、子・親・きょうだいの順番" },
    wari: { name: "法定相続分", sub: "何分の1ずつ" },
    kawaru: { name: "代襲・放棄で変わる", sub: "先に亡くなった・放棄した" },
    shonin: { name: "承認と放棄", sub: "3か月・家庭裁判所" },
    yuigon: { name: "遺言と遺留分", sub: "遺言の形・最低限の取り分" },
  };
  const GRP_WHY = {
    dare: "配偶者はいつも相続人（第890条）。ほかは子、いなければ親、いなければ兄弟姉妹の順です（第887条・第889条）。",
    wari: "法定相続分は第900条。配偶者と子は2分の1ずつ、親となら3分の2、兄弟姉妹となら4分の3が配偶者の分です。",
    kawaru: "先に亡くなった子の分は、その子の子が受けます（第887条・第901条）。放棄した人は初めから相続人でなかったことになります（第939条）。",
    shonin: "知った時から3か月以内に、承認か放棄を決めます（第915条）。放棄は家庭裁判所に申述します（第938条）。",
    yuigon: "自筆証書遺言の形は第968条、後の遺言が優先するのは第1023条、遺留分は第1042条からです。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { dare: "だれが？", wari: "何分の1？", kawaru: "代襲・放棄", shonin: "承認・放棄", yuigon: "遺言" };
  const WHO = ["Aさん", "Bさん", "Cさん", "Dさん"];
  const nOpt = (lv) => (lv === 0 ? 3 : 4);
  function choose(R, lv, ans, pool) {
    const wrong = pickN(R, [...new Set(pool)].filter((x) => x !== ans), nOpt(lv) - 1);
    return shuffle(R, [ans, ...wrong]);
  }
  // 数の選び肢：正解より小さい選び肢の数を同じ割合で決める（正解がいつも大きさの真ん中にならない。cands は [字, 大きさ, 必ず入れるなら true]）
  function chooseBal(R, lv, ans, cands) {
    const n = nOpt(lv) - 1, seen = new Set([ans[1]]), c = [];
    for (const x of cands) if (!seen.has(x[1])) { seen.add(x[1]); c.push(x); }
    const lo = c.filter((x) => x[1] < ans[1]), hi = c.filter((x) => x[1] > ans[1]), mlo = lo.filter((x) => x[2]), mhi = hi.filter((x) => x[2]);
    const a = Math.max(mlo.length, n - hi.length), b = Math.min(n - mhi.length, lo.length), s = a + ri(R, 0, Math.max(0, b - a));
    const take = (arr, must, k) => [...must, ...pickN(R, arr.filter((x) => !x[2]), k - must.length)];
    return shuffle(R, [ans[0], ...take(lo, mlo, s).map((x) => x[0]), ...take(hi, mhi, n - s).map((x) => x[0])]);
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // 分数を「d分のn」にする（約分する）。1 のときは「全部」
  const fr = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? "全部" : `${d}分の${n}`; };
  const KO = ["子1人", "子2人", "子3人", "子4人"];
  const KINDS = [];
  const K = (id, lv, grp, media, name, look, key, why, src, make) => KINDS.push({ id, lv, grp, media, name, look, key, why, src, make });

  // ---- やさしい ----
  K("haigu", 0, "dare", "dare", "配偶者はいつも相続人", "夫や妻は、ほかにだれがいても相続人です。", "配偶者（夫・妻）は、いつも相続人になります。",
    "被相続人の配偶者は、常に相続人となります。子・親・兄弟姉妹がいるときは、その人たちと同じ順位です（第890条）。", ["m890"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), fam = ["子が2人いる", "子はいなくて、父と母がいる", "子も親もいなくて、兄が1人いる"][si], ans = "相続人になる",
        o = choose(R, lv, ans, ["相続人にならない", "子がいないときだけなる", "遺言があるときだけなる", "家庭裁判所が決める"]);
      return { q: `${WHO[w]}が亡くなった。妻がいて、ほかに${fam}。妻は相続人になる？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si } }; });
  K("koAri", 0, "dare", "dare", "子がいれば親は相続人にならない", "親が相続人になるのは、子がいないときです。", "子がいるときは、親（直系尊属）は相続人になりません。",
    "子は相続人になります（第887条）。親（直系尊属）は、子など第887条で相続人になる人がいないときだけ相続人になります（第889条）。", ["m887", "m889"],
    (R, lv) => { const w = ri(R, 0, 3), c = ri(R, 0, 2), si = ri(R, 0, 1), who = ["父", "母"][si], ans = "相続人にならない",
        o = choose(R, lv, ans, ["相続人になる", "子と同じだけ受ける", "配偶者の代わりに受ける"]);
      return { q: `${WHO[w]}が亡くなった。家族は妻と${KO[c]}、それに${who}。${who}は相続人になる？`, opts: o, ans, v: `${c}.${si}.${w}:${o.join(".")}`, a: { c } }; });
  K("kohan", 0, "wari", "wari", "配偶者と子なら2分の1", "配偶者と子のときは半分ずつです。", "相続人が配偶者と子のとき、配偶者の法定相続分は2分の1です。",
    "子と配偶者が相続人のときは、子の相続分と配偶者の相続分は、それぞれ2分の1です（第900条第1号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), c = ri(R, 0, 3), ans = "2分の1", o = choose(R, lv, ans, ["3分の2", "4分の3", "全部", "3分の1"]);
      return { q: `${WHO[w]}が亡くなり、相続人は夫と${KO[c]}。夫の法定相続分は？`, opts: o, ans, v: `${c}.${w}:${o.join(".")}`, a: { c } }; });
  K("kigen3", 0, "shonin", "shonin", "放棄は3か月以内", "相続が始まったと知った時から数えます。", "相続の放棄や承認は、相続の開始を知った時から3か月以内にします。",
    "相続人は、自分のために相続の開始があったことを知った時から3か月以内に、単純承認・限定承認・放棄のどれかをします（第915条第1項）。", ["m915"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), what = ["借金のほうが多いので、相続を放棄したい", "相続を放棄するか迷っている", "財産を調べてから放棄を決めたい"][si], ans = "知った時から3か月以内",
        o = chooseBal(R, lv, [ans, 90], [["知った時から2週間以内", 14], ["知った時から1か月以内", 30], ["知った時から6か月以内", 180], ["知った時から1年以内", 365], ["知った時から2年以内", 730], ["知った時から10年以内", 3650], ["いつまででもよい", 1e9]]);
      return { q: `${WHO[w]}は父が亡くなったと知った。${what}。いつまでにする？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("hokiDoko", 0, "shonin", "shonin", "放棄は家庭裁判所へ", "家族の話し合いだけでは放棄になりません。", "相続の放棄は、家庭裁判所に申述してします。",
    "相続の放棄をしようとする人は、その旨を家庭裁判所に申述しなければなりません（第938条）。", ["m938"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), who = ["父", "母"][si], ans = "家庭裁判所に申述する",
        o = choose(R, lv, ans, ["市役所に届け出る", "ほかの家族に手紙を書く", "銀行に伝える", "税務署に届け出る"]);
      return { q: `${WHO[w]}は亡くなった${who}の相続を放棄したい。どうする？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("yuigon15", 0, "yuigon", "yuigon", "遺言は15歳から", "成人（18歳）より早い年齢です。", "15歳になれば、遺言をすることができます。",
    "15歳に達した者は、遺言をすることができます（第961条）。", ["m961"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), q = si ? `${WHO[w]}は自分で遺言を書きたい。遺言ができるのは何歳から？` : "民法では、遺言は何歳からできる？", ans = "15歳",
        o = choose(R, lv, ans, ["12歳", "18歳", "20歳", "16歳"]);
      return { q, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });

  // ---- ふつう ----
  // 家族：配偶者 h（0/1）・子 c 人・親 p 人・きょうだい b 人。相続人は 配偶者＋（子→親→きょうだい の先の順位）
  const FAM = [[1, 2, 2, 1], [1, 0, 2, 2], [1, 0, 1, 1], [1, 0, 0, 2], [0, 2, 1, 1], [0, 0, 2, 1], [1, 0, 0, 0], [0, 0, 0, 2], [1, 1, 0, 3], [0, 1, 2, 0]];
  function famText(f) {
    const [h, c, p, b] = f, a = [];
    if (h) a.push("妻"); if (c) a.push(`子${c}人`); if (p) a.push(p === 2 ? "父と母" : "母"); if (b) a.push(`兄${b}人`);
    return a.join("・");
  }
  function heirs(f) {
    const [h, c, p, b] = f, r = c ? "子" : p ? "親" : b ? "兄" : null;
    return h ? (r ? `妻と${r}` : "妻だけ") : `${r}だけ`;
  }
  K("dareWhich", 1, "dare", "dare", "相続人の順番", "子→親→きょうだいの順。前の順位がいれば後ろはなし。", "配偶者はいつも。ほかは子、いなければ親、いなければ兄弟姉妹です。",
    "配偶者は常に相続人です（第890条）。ほかは子が先で、子がいなければ親、親もいなければ兄弟姉妹が相続人になります（第887条・第889条）。", ["m890", "m887", "m889"],
    (R, lv) => { const k = ri(R, 0, FAM.length - 1), w = ri(R, 0, 3), ans = heirs(FAM[k]),
        o = choose(R, lv, ans, ["妻と子", "妻と親", "妻と兄", "妻だけ", "子だけ", "親だけ", "兄だけ", "妻と子と親"]);
      return { q: `${WHO[w]}が亡くなった。生きている家族は ${famText(FAM[k])}（ほかにいない）。相続人はだれ？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("bunHaigu", 1, "wari", "wari", "配偶者の取り分は相手で変わる", "子なら2分の1、親なら3分の2、きょうだいなら4分の3。", "配偶者の相続分は、子とは2分の1、親とは3分の2、兄弟姉妹とは4分の3です。",
    "配偶者の相続分は、子と相続するとき2分の1、親（直系尊属）とは3分の2、兄弟姉妹とは4分の3です（第900条第1号〜第3号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), t = ri(R, 0, 2), who = ["子2人", "父と母", "兄と姉"][t], ans = ["2分の1", "3分の2", "4分の3"][t],
        o = choose(R, lv, ans, ["2分の1", "3分の2", "4分の3", "3分の1", "全部"]);
      return { q: `${WHO[w]}が亡くなり、相続人は妻と${who}。妻の法定相続分は？`, opts: o, ans, v: `${t}.${w}:${o.join(".")}`, a: { t } }; });
  K("bunKo", 1, "wari", "wari", "子は半分を人数で分ける", "子の分（2分の1）を、子の人数で等しく分けます。", "配偶者と子のとき、子全体で2分の1。それを子の人数で等しく分けます。",
    "子と配偶者が相続人のとき、子の相続分は2分の1です。子が何人かいるときは、等しく分けます（第900条第1号・第4号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 2, 4), ans = fr(1, 2 * n),
        o = choose(R, lv, ans, [fr(1, n), fr(1, n + 1), fr(1, 4 * n), fr(1, 2 * n + 2), "2分の1"]);
      return { q: `${WHO[w]}が亡くなり、相続人は妻と子${n}人。子1人の法定相続分は？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });
  K("bunOya", 1, "wari", "wari", "親の分は3分の1", "配偶者と親なら、親全体で3分の1です。", "配偶者と親のとき、親全体で3分の1。父母2人なら等しく分けます。",
    "配偶者と直系尊属が相続人のとき、直系尊属の相続分は3分の1です。何人かいるときは等しく分けます（第900条第2号・第4号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), p = ri(R, 1, 2), fam = p === 2 ? "父と母（子はいない）" : "母（子はいない。父は先に亡くなった）", ans = fr(1, 3 * p),
        o = choose(R, lv, ans, ["3分の1", "6分の1", "4分の1", "2分の1", "8分の1"]);
      return { q: `${WHO[w]}が亡くなり、相続人は夫と${fam}。母の法定相続分は？`, opts: o, ans, v: `${p}.${w}:${o.join(".")}`, a: { p } }; });
  K("bunKyodai", 1, "wari", "wari", "きょうだいの分は4分の1", "配偶者ときょうだいなら、きょうだい全体で4分の1。", "配偶者と兄弟姉妹のとき、兄弟姉妹全体で4分の1。人数で等しく分けます。",
    "配偶者と兄弟姉妹が相続人のとき、兄弟姉妹の相続分は4分の1です。何人かいるときは等しく分けます（第900条第3号・第4号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 1, 3), sib = ["兄1人", "兄と弟", "兄と姉と弟"][n - 1], ans = fr(1, 4 * n),
        o = choose(R, lv, ans, [fr(1, 2 * n), fr(1, 3 * n), fr(1, n + 1), fr(1, 4 * n + 4), "4分の3"]);
      return { q: `${WHO[w]}が亡くなった。子も親もいない。相続人は妻と${sib}（みな父母が同じ）。兄の法定相続分は？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });
  K("gakuKo", 1, "wari", "wari", "財産を相続分で分ける", "まず割合、それから金額。", "配偶者と子のとき、子全体で2分の1を人数で分けて、財産にかけます。",
    "子と配偶者が相続人のとき、子の相続分は2分の1で、子が何人かいるときは等しく分けます（第900条第1号・第4号）。この割合を財産の額にかけます。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 1, 3), E = [1200, 2400, 3600, 4800, 6000][ri(R, 0, 4)], man = (x) => `${x}万円`, ans = man(E / (2 * n)),
        o = chooseBal(R, lv, [ans, E / (2 * n)], [E / n, E / (n + 1), E / (4 * n), E / (8 * n), E / 2, 3 * E / (4 * n), E / (2 * n) + 100, E / (2 * n) - 100].map((x) => [man(x), x]));
      return { q: `${WHO[w]}が亡くなった。財産は${E}万円（借金なし・遺言なし）。相続人は妻と子${n}人。法定相続分どおりなら子1人分は？`, opts: o, ans, v: `${E}.${n}.${w}:${o.join(".")}`, a: { E, n } }; });
  K("jihitsu", 1, "yuigon", "yuigon", "自筆証書遺言の形", "財産の一覧（目録）だけは手書きでなくてよい。", "自筆証書遺言は全文・日付・氏名を自分で書き、印を押します。財産目録は手書きでなくてもよいです。",
    "自筆証書遺言は、全文・日付・氏名を自書し、印を押します。財産目録は自書しなくてよく、その毎ページに署名し印を押します（第968条第1項・第2項）。", ["m968"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), q = si ? `${WHO[w]}は自筆証書遺言を書く。パソコンで作って印刷してよいのはどれ？` : `${WHO[w]}は自筆証書遺言を書く。手書きでなくてもよいのはどれ？`, ans = "財産の目録（毎ページに署名と印）",
        o = choose(R, lv, ans, ["本文（だれに何をあげるか）", "日付", "自分の名前", "全部（最後に署名だけ）"]);
      return { q, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("tekkai", 1, "yuigon", "yuigon", "遺言が2通あったら", "内容がぶつかる部分は、後の遺言が勝ちます。", "前の遺言と後の遺言がぶつかる部分は、後の遺言で前の遺言を撤回したとみなされます。",
    "前の遺言が後の遺言と抵触するときは、その抵触する部分は、後の遺言で前の遺言を撤回したものとみなされます（第1023条第1項）。", ["m1023"],
    (R, lv) => { const w = ri(R, 0, 3), y1 = ri(R, 2015, 2019), y2 = y1 + ri(R, 2, 5), what = ["家", "土地", "預金"][ri(R, 0, 2)], ans = `${y2}年の遺言`,
        o = choose(R, lv, ans, [`${y1}年の遺言`, "2通とも無効", "家族の話し合いで選ぶ", "半分ずつ分ける"]);
      return { q: `${WHO[w]}の遺言が2通見つかった。${y1}年の遺言は「${what}は長男に」、${y2}年の遺言は「${what}は長女に」。${what}はどちらによる？`, opts: o, ans, v: `${y1}.${y2}.${what}.${w}:${o.join(".")}`, a: { y1, y2 } }; });
  K("tanjun", 1, "shonin", "shonin", "何もしないと単純承認", "3か月の間に放棄も限定承認もしないと…", "3か月以内に限定承認も放棄もしないと、単純承認（借金も含めて受け継ぐ）とみなされます。",
    "相続人が第915条第1項の期間内に限定承認も相続の放棄もしなかったときは、単純承認をしたものとみなされます（第921条第2号）。", ["m921", "m915"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 4, 8), ans = "単純承認したとみなされる",
        o = choose(R, lv, ans, ["放棄したとみなされる", "限定承認したとみなされる", "相続人でなくなる", "いつでも放棄できる"]);
      return { q: `${WHO[w]}は父の相続を知ってから${m}か月、何もしていない（期間はのばしていない）。どうなる？`, opts: o, ans, v: `${m}.${w}:${o.join(".")}`, a: { m } }; });

  // ---- むずかしい ----
  K("daishu", 2, "kawaru", "kawaru", "代襲相続の取り分", "亡くなった子の分を、その子の子が等しく分けます。", "先に亡くなった子の分（本人が受けるはずだった分）を、その子の子（孫）が人数で分けます。",
    "子が先に亡くなっているときは、その子の子が代襲して相続人になり、親が受けるはずだった分を等しく分けます（第887条第2項・第901条第1項）。", ["m887", "m901"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 2, 3), m = ri(R, 2, 3), ans = fr(1, 2 * k * m),
        o = choose(R, lv, ans, [fr(1, 2 * k), fr(1, 2 * (k - 1 + m)), fr(1, k * m), fr(1, 4 * k * m), fr(1, 2 * m)]);
      return { q: `${WHO[w]}が亡くなった。相続人は妻と子${k}人のはずだが、子の1人は先に亡くなり、その子に子（孫）が${m}人いる。孫1人の法定相続分は？`, opts: o, ans, v: `${k}.${m}.${w}:${o.join(".")}`, a: { k, m } }; });
  K("hokiShare", 2, "kawaru", "kawaru", "放棄した人の分", "放棄は初めから相続人でなかったことになり、代襲もしません。", "放棄した子は初めから相続人でなかったことになります。残りの子で分け、放棄した人の子は代わりに受けません。",
    "相続の放棄をした者は、初めから相続人とならなかったものとみなされます（第939条）。代襲相続の理由（第887条第2項）に放棄は入っていません。", ["m939", "m887"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 2, 4), g = ri(R, 0, 1), ans = fr(1, 2 * (n - 1)),
        o = choose(R, lv, ans, [fr(1, 2 * n), fr(1, n), fr(1, 2 * n + 2), fr(1, 4 * (n - 1)), "2分の1", fr(1, n + 1), "受けない"]);
      return { q: `${WHO[w]}が亡くなり、相続人は妻と子${n}人。子の1人が相続を放棄した${g ? "（その子には子が2人いる）" : ""}。ほかの子1人の法定相続分は？`, opts: o, ans, v: `${n}.${g}.${w}:${o.join(".")}`, a: { n, g } }; });
  K("hanketsu", 2, "wari", "wari", "父母の片方だけ同じきょうだい", "父母の一方だけ同じきょうだいは、双方同じきょうだいの半分。", "父母の片方だけが同じ兄弟姉妹の相続分は、父母の両方が同じ兄弟姉妹の2分の1です。",
    "兄弟姉妹が何人かいるときは等しく分けますが、父母の一方のみを同じくする兄弟姉妹の相続分は、父母の双方を同じくする兄弟姉妹の2分の1です（第900条第4号）。", ["m900"],
    (R, lv) => { const w = ri(R, 0, 3), f = ri(R, 1, 2), si = ri(R, 0, 1), W = 2 * f + 1, ans = si ? fr(2, 4 * W) : fr(1, 4 * W),
        o = choose(R, lv, ans, [fr(1, 4 * W), fr(2, 4 * W), fr(1, 4 * (f + 1)), fr(1, 2 * W), fr(1, 8 * (f + 1))]);
      return { q: `${WHO[w]}が亡くなった。子も親もいない。相続人は妻と、父母が同じ兄${f}人と、父だけが同じ弟1人。${si ? "兄1人" : "弟"}の法定相続分は？`, opts: o, ans, v: `${f}.${si}.${w}:${o.join(".")}`, a: { f, si } }; });
  K("iryubun", 2, "yuigon", "yuigon", "遺留分の割合", "親だけなら3分の1、それ以外は2分の1。それに相続分をかけます。", "遺留分は、親だけが相続人なら財産の3分の1、ほかは2分の1。何人かいれば各自の相続分をかけます。",
    "遺留分は、直系尊属のみが相続人なら3分の1、それ以外は2分の1です。相続人が何人かいるときは、これに各自の相続分をかけます（第1042条）。", ["m1042", "m900"],
    (R, lv) => { const w = ri(R, 0, 3), t = ri(R, 0, 2), n = ri(R, 1, 3), fam = [`妻と子${n}人`, "父と母だけ（子・配偶者はいない）", "妻だけ"][t], who = ["子1人", "母", "妻"][t],
        ans = [fr(1, 4 * n), fr(1, 6), fr(1, 2)][t], o = choose(R, lv, ans, [fr(1, 4 * n), fr(1, 2 * n), fr(1, 6), fr(1, 3), fr(1, 2), fr(1, 4)]);
      return { q: `${WHO[w]}が亡くなった。相続人は${fam}。遺言で財産が全部ほかの人へ。${who}の遺留分は財産の何分の1？`, opts: o, ans, v: `${t}.${n}.${w}:${o.join(".")}`, a: { t, n } }; });
  K("iryuKyodai", 2, "yuigon", "yuigon", "兄弟姉妹に遺留分はない", "遺留分があるのは「兄弟姉妹以外」の相続人です。", "兄弟姉妹には遺留分がありません。遺言で全部ほかの人へ渡ると、兄弟姉妹は受けられません。",
    "遺留分を受けるのは兄弟姉妹以外の相続人です（第1042条第1項）。兄弟姉妹が相続人でも、遺留分はありません。", ["m1042"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), sib = ["兄1人", "姉1人", "兄と弟"][si], to = ["友人", "近所の人", "お世話になった団体"][ri(R, 0, 2)], ans = "遺留分はない",
        o = choose(R, lv, ans, ["財産の2分の1", "財産の4分の1", "財産の3分の1", "財産の8分の1"]);
      return { q: `${WHO[w]}が亡くなった。妻・子・親はいない。相続人は${sib}。遺言で財産は全部${to}へ。きょうだいの遺留分は？`, opts: o, ans, v: `${si}.${to}.${w}:${o.join(".")}`, a: { si } }; });
  K("iryuJiko", 2, "yuigon", "yuigon", "遺留分の請求の期限", "知った時から1年、相続開始から10年。", "遺留分侵害額の請求は、相続の開始と侵害する贈与・遺贈を知った時から1年でできなくなります（開始から10年でも）。",
    "遺留分侵害額の請求権は、相続の開始と遺留分を侵害する贈与・遺贈を知った時から1年で時効になります。相続開始から10年たったときも同じです（第1048条）。", ["m1048"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), ans = "知った時から1年（開始から10年まで）",
        o = choose(R, lv, ans, ["知った時から3か月", "知った時から5年", "いつまででもよい", "知った時から10年（開始から20年まで）"]);
      return { q: `${WHO[w]}は${si ? "父" : "母"}の遺言で財産が全部ほかの人へ渡ったと知った。遺留分侵害額の請求ができるのは？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("gentei", 2, "shonin", "shonin", "限定承認は全員で", "相続人が何人かいると、ひとりだけではできません。", "限定承認（受けた財産の範囲で借金を払う）は、相続人が何人かいるときは全員でします。",
    "限定承認は、相続によって得た財産の限度で債務を払うと留保してする承認です（第922条）。相続人が何人かいるときは全員が共同してのみできます（第923条）。", ["m923"],
    (R, lv) => { const w = ri(R, 0, 3), n = ri(R, 2, 4), ans = "相続人全員でしないとできない",
        o = choose(R, lv, ans, ["ひとりだけでもできる", "半分以上が賛成すればできる", "長男が決める", "家庭裁判所が全員の分を決める"]);
      return { q: `${WHO[w]}は亡くなった父の財産の範囲で借金を払う「限定承認」をしたい。相続人は子${n}人。どうなる？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });

  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.media], type: "act", rev: false, src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級は前の日の上級と同じ種類を避ける。種類を毎週決める順でならべ、半分ずつ1日おきに交代する（前の日と同じ半分は使わない）。
  // 前のやり方（日付だけで3つ引く）では上級の約半分が前の日と同じ種類だった（2026-12-22 おもしろさの見直し）。2026-12-24 より前の日は前のやり方のまま（過去の日は変えない）。
  const NEW_HARD = "2026-12-24";
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date < NEW_HARD) return hardOld(date);
    const dh = dailyTags(date)[4].split("|")[0], n = Math.floor(Date.parse(date + "T00:00:00Z") / 864e5);
    const all = pickN(rng(seedOf("hardhalf:" + Math.floor(n / 14))), kindsOf(2).slice(), 99), cut = Math.ceil(all.length / 2);
    const mine = (n % 2 ? all.slice(cut) : all.slice(0, cut)).filter((x) => x !== dh), other = all.filter((x) => x !== dh && !mine.includes(x));
    const R = rng(seedOf("hard:" + date)), h = pickN(R, mine, 3);
    if (h.length < 3) h.push(...pickN(R, other, 3 - h.length));
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  const SZK = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, MEDIA, FAM, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SZK; else root.SZK = SZK;
})(typeof self !== "undefined" ? self : this);
