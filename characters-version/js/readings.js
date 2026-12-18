// Graded readings. Each sentence: [japanese with {漢字|かんじ} furigana, English]
window.READINGS = [
{
  id: 'jiko', lv: 5, title: '{自己紹介|じこしょうかい}', en: 'Self-introduction',
  s: [
    ['はじめまして。', 'Nice to meet you.'],
    ['{私|わたし}の{名前|なまえ}はアンナです。', 'My name is Anna.'],
    ['カナダから{来|き}ました。', 'I came from Canada.'],
    ['{今|いま}、{東京|とうきょう}に{住|す}んでいます。', 'I live in Tokyo now.'],
    ['{大学|だいがく}で{日本語|にほんご}を{勉強|べんきょう}しています。', 'I am studying Japanese at university.'],
    ['{趣味|しゅみ}は{料理|りょうり}と{写真|しゃしん}です。', 'My hobbies are cooking and photography.'],
    ['どうぞよろしくお{願|ねが}いします。', 'I look forward to getting to know you.'],
  ],
},
{
  id: 'asa', lv: 5, title: '{私|わたし}の{朝|あさ}', en: 'My morning',
  s: [
    ['{私|わたし}は{毎朝|まいあさ}{六時|ろくじ}に{起|お}きます。', 'I get up at six every morning.'],
    ['まず、シャワーを{浴|あ}びます。', 'First, I take a shower.'],
    ['それから、パンと{卵|たまご}を{食|た}べて、コーヒーを{飲|の}みます。', 'Then I eat bread and eggs and drink coffee.'],
    ['{七時半|しちじはん}に{家|いえ}を{出|で}ます。', 'I leave home at 7:30.'],
    ['{駅|えき}まで{歩|ある}いて{十分|じゅっぷん}です。', 'It is a ten-minute walk to the station.'],
    ['{電車|でんしゃ}はいつも{込|こ}んでいますが、{本|ほん}を{読|よ}みます。', 'The train is always crowded, but I read a book.'],
    ['{会社|かいしゃ}に{八時半|はちじはん}に{着|つ}きます。', 'I arrive at the office at 8:30.'],
  ],
},
{
  id: 'kaimono', lv: 5, title: 'コンビニで', en: 'At the convenience store',
  s: [
    ['{店員|てんいん}：いらっしゃいませ。', 'Clerk: Welcome.'],
    ['{客|きゃく}：すみません、お{弁当|べんとう}はどこですか。', 'Customer: Excuse me, where are the boxed lunches?'],
    ['{店員|てんいん}：あちらです。', 'Clerk: Over there.'],
    ['{客|きゃく}：これをお{願|ねが}いします。', 'Customer: This one, please.'],
    ['{店員|てんいん}：お{弁当|べんとう}は{温|あたた}めますか。', 'Clerk: Shall I heat up the bento?'],
    ['{客|きゃく}：はい、お{願|ねが}いします。', 'Customer: Yes, please.'],
    ['{店員|てんいん}：{五百八十円|ごひゃくはちじゅうえん}です。', 'Clerk: That\'s 580 yen.'],
    ['{客|きゃく}：カードで{払|はら}ってもいいですか。', 'Customer: Can I pay by card?'],
    ['{店員|てんいん}：はい、どうぞ。ありがとうございました。', 'Clerk: Yes, go ahead. Thank you very much.'],
  ],
},
{
  id: 'kyoto', lv: 4, title: '{京都|きょうと}への{旅行|りょこう}', en: 'A trip to Kyoto',
  s: [
    ['{先月|せんげつ}、{友達|ともだち}と{京都|きょうと}へ{旅行|りょこう}に{行|い}きました。', 'Last month I went on a trip to Kyoto with a friend.'],
    ['{東京|とうきょう}から{新幹線|しんかんせん}で{二時間|にじかん}ぐらいかかりました。', 'It took about two hours from Tokyo by bullet train.'],
    ['{京都|きょうと}には{古|ふる}いお{寺|てら}や{神社|じんじゃ}がたくさんあります。', 'Kyoto has many old temples and shrines.'],
    ['{金閣寺|きんかくじ}はとてもきれいでしたが、{人|ひと}が{多|おお}かったです。', 'Kinkaku-ji was very beautiful, but it was crowded.'],
    ['{昼|ひる}ご{飯|はん}に{湯豆腐|ゆどうふ}を{食|た}べました。', 'We had boiled tofu for lunch.'],
    ['{初|はじ}めて{食|た}べましたが、{思|おも}ったより{美味|おい}しかったです。', 'It was my first time eating it, and it was tastier than I expected.'],
    ['{夜|よる}は{旅館|りょかん}に{泊|と}まって、{温泉|おんせん}に{入|はい}りました。', 'At night we stayed at a ryokan and bathed in a hot spring.'],
    ['また{行|い}きたいと{思|おも}います。', 'I think I\'d like to go again.'],
  ],
},
{
  id: 'tegami', lv: 4, title: '{先生|せんせい}への{手紙|てがみ}', en: 'A letter to a teacher',
  s: [
    ['{山本|やまもと}{先生|せんせい}、お{元気|げんき}ですか。', 'Professor Yamamoto, how are you?'],
    ['{日本|にほん}に{来|き}てから、もう{三|さん}か{月|げつ}になりました。', 'It has already been three months since I came to Japan.'],
    ['{最初|さいしょ}は{日本語|にほんご}がよく{分|わ}からなくて、{大変|たいへん}でした。', 'At first I couldn\'t understand Japanese well, and it was hard.'],
    ['でも、{今|いま}は{少|すこ}しずつ{話|はな}せるようになりました。', 'But now I have gradually become able to speak.'],
    ['{先週|せんしゅう}、ホストファミリーが{富士山|ふじさん}に{連|つ}れて{行|い}ってくれました。', 'Last week my host family took me to Mt. Fuji.'],
    ['{天気|てんき}がよかったので、{景色|けしき}がとてもきれいでした。', 'The weather was good, so the view was beautiful.'],
    ['{先生|せんせい}に{教|おし}えていただいたことは、{毎日|まいにち}{役|やく}に{立|た}っています。', 'What you taught me is useful every day.'],
    ['お{体|からだ}に{気|き}をつけてください。', 'Please take care of yourself.'],
  ],
},
];
