// More graded stories. Each line: [romaji, English, written Japanese (for the voice), kana].
// q: comprehension questions as [question, [choices], index of the right choice].
window.STORIES.push(
  {"id":"kazoku","lv":5,"title":"watashi no kazoku","en":"My family","s":[
    ["watashi no kazoku wa yonin desu.","There are four people in my family.","私の家族は四人です。","わたしのかぞくはよにんです。"],
    ["chichi to haha to ani to watashi desu.","My father, my mother, my older brother and me.","父と母と兄と私です。","ちちとははとあにとわたしです。"],
    ["chichi wa ginkou de hatarakimasu.","My father works at a bank.","父は銀行で働きます。","ちちはぎんこうではたらきます。"],
    ["haha wa ryouri ga jouzu desu.","My mother is good at cooking.","母は料理が上手です。","はははりょうりがじょうずです。"],
    ["ani wa daigakusei desu.","My older brother is a university student.","兄は大学生です。","あにはだいがくせいです。"],
    ["ani wa sakkaa ga suki desu.","My older brother likes soccer.","兄はサッカーが好きです。","あにはさっかーがすきです。"],
    ["uchi ni wa neko mo imasu.","We also have a cat at home.","うちには猫もいます。","うちにはねこもいます。"],
    ["neko no namae wa tama desu.","The cat's name is Tama.","猫の名前はタマです。","ねこのなまえはたまです。"]],
   "q":[["Where does the father work?",["At a school","At a bank","At a hospital"],1],["Who is good at cooking?",["The mother","The older brother","The cat"],0],["What does the older brother like?",["Baseball","Music","Soccer"],2]]},

  {"id":"tenki","lv":5,"title":"kyou no tenki","en":"Today's weather","s":[
    ["kyou wa ii tenki desu.","The weather is nice today.","今日はいい天気です。","きょうはいいてんきです。"],
    ["sora ga aoi desu.","The sky is blue.","空が青いです。","そらがあおいです。"],
    ["demo, chotto samui desu.","But it's a little cold.","でも、ちょっと寒いです。","でも、ちょっとさむいです。"],
    ["kinou wa ame deshita.","Yesterday it rained.","昨日は雨でした。","きのうはあめでした。"],
    ["ashita wa yuki desu.","Tomorrow it will snow.","明日は雪です。","あしたはゆきです。"],
    ["watashi wa yuki ga suki desu.","I like snow.","私は雪が好きです。","わたしはゆきがすきです。"],
    ["ashita, tomodachi to kouen e ikimasu.","Tomorrow I'll go to the park with a friend.","明日、友達と公園へ行きます。","あした、ともだちとこうえんへいきます。"]],
   "q":[["What was the weather yesterday?",["Rain","Snow","Sunny"],0],["What will the weather be tomorrow?",["Rain","Snow","Hot"],1],["Where will they go tomorrow?",["To school","To the park","To the sea"],1]]},

  {"id":"resutoran","lv":5,"title":"resutoran de","en":"At a restaurant","s":[
    ["tenin: irasshaimase. nanmei sama desu ka.","Server: Welcome. How many people?","店員：いらっしゃいませ。何名様ですか。","てんいん：いらっしゃいませ。なんめいさまですか。"],
    ["kyaku: futari desu.","Customer: Two.","客：二人です。","きゃく：ふたりです。"],
    ["tenin: kochira e douzo.","Server: This way, please.","店員：こちらへどうぞ。","てんいん：こちらへどうぞ。"],
    ["kyaku: sumimasen, menyuu o kudasai.","Customer: Excuse me, the menu please.","客：すみません、メニューをください。","きゃく：すみません、めにゅーをください。"],
    ["kyaku: raamen o futatsu onegaishimasu.","Customer: Two ramen, please.","客：ラーメンを二つお願いします。","きゃく：らーめんをふたつおねがいします。"],
    ["tenin: onomimono wa ikaga desu ka.","Server: Would you like something to drink?","店員：お飲み物はいかがですか。","てんいん：おのみものはいかがですか。"],
    ["kyaku: mizu de ii desu.","Customer: Water is fine.","客：水でいいです。","きゃく：みずでいいです。"],
    ["kyaku: gochisousama deshita. oishikatta desu.","Customer: Thank you for the meal. It was delicious.","客：ごちそうさまでした。おいしかったです。","きゃく：ごちそうさまでした。おいしかったです。"]],
   "q":[["How many people are eating?",["One","Two","Three"],1],["What do they order?",["Sushi","Ramen","Curry"],1],["What do they drink?",["Tea","Beer","Water"],2]]},

  {"id":"eki","lv":5,"title":"eki de","en":"At the station","s":[
    ["sumimasen, tokyo eki wa doko desu ka.","Excuse me, where is Tokyo Station?","すみません、東京駅はどこですか。","すみません、とうきょうえきはどこですか。"],
    ["tokyo eki desu ka. densha de juppun gurai desu.","Tokyo Station? It's about ten minutes by train.","東京駅ですか。電車で十分ぐらいです。","とうきょうえきですか。でんしゃでじゅっぷんぐらいです。"],
    ["nanban sen desu ka.","Which platform is it?","何番線ですか。","なんばんせんですか。"],
    ["sanban sen desu.","It's platform three.","三番線です。","さんばんせんです。"],
    ["kippu wa ikura desu ka.","How much is a ticket?","切符はいくらですか。","きっぷはいくらですか。"],
    ["nihyaku en desu.","It's 200 yen.","二百円です。","にひゃくえんです。"],
    ["wakarimashita. arigatou gozaimasu.","I see. Thank you very much.","分かりました。ありがとうございます。","わかりました。ありがとうございます。"]],
   "q":[["How long does it take by train?",["About 5 minutes","About 10 minutes","About an hour"],1],["Which platform?",["Platform 1","Platform 3","Platform 8"],1],["How much is the ticket?",["200 yen","300 yen","1,000 yen"],0]]},

  {"id":"shuumatsu","lv":5,"title":"shuumatsu","en":"The weekend","s":[
    ["doyoubi ni depaato e ikimashita.","On Saturday I went to a department store.","土曜日にデパートへ行きました。","どようびにでぱーとへいきました。"],
    ["atarashii kutsu o kaimashita.","I bought new shoes.","新しい靴を買いました。","あたらしいくつをかいました。"],
    ["sorekara, kissaten de koohii o nomimashita.","After that, I drank coffee at a café.","それから、喫茶店でコーヒーを飲みました。","それから、きっさてんでこーひーをのみました。"],
    ["nichiyoubi wa doko mo ikimasendeshita.","On Sunday I didn't go anywhere.","日曜日はどこも行きませんでした。","にちようびはどこもいきませんでした。"],
    ["ie de hon o yomimashita.","I read a book at home.","家で本を読みました。","いえでほんをよみました。"],
    ["yoru, terebi de eiga o mimashita.","At night I watched a movie on TV.","夜、テレビで映画を見ました。","よる、てれびでえいがをみました。"],
    ["tanoshii shuumatsu deshita.","It was a fun weekend.","楽しい週末でした。","たのしいしゅうまつでした。"]],
   "q":[["What did they buy on Saturday?",["A book","Shoes","A bag"],1],["What did they do on Sunday?",["Went shopping","Stayed home and read","Went to a café"],1],["How was the weekend?",["Boring","Busy","Fun"],2]]},

  {"id":"tanjoubi","lv":5,"title":"tanjoubi","en":"A birthday","s":[
    ["kyou wa tomodachi no tanjoubi desu.","Today is my friend's birthday.","今日は友達の誕生日です。","きょうはともだちのたんじょうびです。"],
    ["tomodachi wa hatachi ni narimasu.","My friend is turning twenty.","友達は二十歳になります。","ともだちははたちになります。"],
    ["watashi wa keeki o tsukurimashita.","I made a cake.","私はケーキを作りました。","わたしはけーきをつくりました。"],
    ["purezento wa akai seetaa desu.","The present is a red sweater.","プレゼントは赤いセーターです。","ぷれぜんとはあかいせーたーです。"],
    ["minna de uta o utaimashita.","We all sang a song together.","みんなで歌を歌いました。","みんなでうたをうたいました。"],
    ["tomodachi wa totemo yorokobimashita.","My friend was very happy.","友達はとても喜びました。","ともだちはとてもよろこびました。"],
    ["otanjoubi omedetou!","Happy birthday!","お誕生日おめでとう！","おたんじょうびおめでとう！"]],
   "q":[["How old is the friend turning?",["Eighteen","Twenty","Thirty"],1],["What did the speaker make?",["A cake","A card","Dinner"],0],["What is the present?",["A blue hat","A red sweater","A book"],1]]},

  {"id":"kaze","lv":5,"title":"kaze o hikimashita","en":"I caught a cold","s":[
    ["kesa, atama ga itakatta desu.","This morning I had a headache.","今朝、頭が痛かったです。","けさ、あたまがいたかったです。"],
    ["nodo mo itai desu.","My throat hurts too.","のども痛いです。","のどもいたいです。"],
    ["netsu ga sanjuuhachido arimasu.","I have a fever of 38 degrees.","熱が三十八度あります。","ねつがさんじゅうはちどあります。"],
    ["kyou wa kaisha o yasumimashita.","I took the day off work today.","今日は会社を休みました。","きょうはかいしゃをやすみました。"],
    ["byouin e itte, kusuri o moraimashita.","I went to the hospital and got medicine.","病院へ行って、薬をもらいました。","びょういんへいって、くすりをもらいました。"],
    ["isha wa \"yukkuri yasunde kudasai\" to iimashita.","The doctor said, \"Please rest well.\"","医者は「ゆっくり休んでください」と言いました。","いしゃは「ゆっくりやすんでください」といいました。"],
    ["kyou wa hayaku nemasu.","I'll go to bed early today.","今日は早く寝ます。","きょうははやくねます。"]],
   "q":[["What hurt this morning?",["Head","Stomach","Leg"],0],["How high is the fever?",["37 degrees","38 degrees","39 degrees"],1],["What did the doctor say?",["Go back to work","Please rest well","Don't take medicine"],1]]},

  {"id":"kouen","lv":5,"title":"kouen de","en":"In the park","s":[
    ["nichiyoubi no asa, kouen e ikimashita.","On Sunday morning I went to the park.","日曜日の朝、公園へ行きました。","にちようびのあさ、こうえんへいきました。"],
    ["kouen ni wa hito ga takusan imashita.","There were lots of people in the park.","公園には人がたくさんいました。","こうえんにはひとがたくさんいました。"],
    ["kodomotachi ga asonde imashita.","Children were playing.","子供たちが遊んでいました。","こどもたちがあそんでいました。"],
    ["ookii ki no shita de bentou o tabemashita.","I ate a packed lunch under a big tree.","大きい木の下で弁当を食べました。","おおきいきのしたでべんとうをたべました。"],
    ["inu o sanpo shite iru hito mo imashita.","There were also people walking dogs.","犬を散歩している人もいました。","いぬをさんぽしているひともいました。"],
    ["shizuka de, kirei na kouen desu.","It's a quiet, pretty park.","静かで、きれいな公園です。","しずかで、きれいなこうえんです。"],
    ["mata raishuu ikitai desu.","I want to go again next week.","また来週行きたいです。","またらいしゅういきたいです。"]],
   "q":[["When did they go to the park?",["Saturday evening","Sunday morning","Monday afternoon"],1],["Where did they eat lunch?",["At a café","Under a big tree","At home"],1],["When do they want to go again?",["Tomorrow","Next week","Next year"],1]]},

  {"id":"hikkoshi","lv":4,"title":"hikkoshi","en":"Moving house","s":[
    ["senshuu, atarashii apaato ni hikkoshimashita.","Last week I moved into a new apartment.","先週、新しいアパートに引っ越しました。","せんしゅう、あたらしいあぱーとにひっこしました。"],
    ["mae no heya wa semakute, eki kara tookatta desu.","My old room was small and far from the station.","前の部屋は狭くて、駅から遠かったです。","まえのへやはせまくて、えきからとおかったです。"],
    ["atarashii heya wa hirokute, akarui desu.","The new room is spacious and bright.","新しい部屋は広くて、明るいです。","あたらしいへやはひろくて、あかるいです。"],
    ["eki made aruite gofun shika kakarimasen.","It only takes five minutes to walk to the station.","駅まで歩いて五分しかかかりません。","えきまであるいてごふんしかかかりません。"],
    ["tomodachi ga nimotsu o hakobu no o tetsudatte kuremashita.","A friend helped me carry my things.","友達が荷物を運ぶのを手伝ってくれました。","ともだちがにもつをはこぶのをてつだってくれました。"],
    ["orei ni, piza o gochisou shimashita.","As thanks, I treated them to pizza.","お礼に、ピザをごちそうしました。","おれいに、ぴざをごちそうしました。"],
    ["kondo no doyoubi ni, kinjo no hito ni aisatsu ni ikou to omoimasu.","This Saturday I'm thinking of going to greet the neighbors.","今度の土曜日に、近所の人にあいさつに行こうと思います。","こんどのどようびに、きんじょのひとにあいさつにいこうとおもいます。"]],
   "q":[["What was the old room like?",["Big and bright","Small and far from the station","Expensive"],1],["How long is the walk to the station now?",["Five minutes","Fifteen minutes","Thirty minutes"],0],["How did they thank their friend?",["With money","With pizza","With a present"],1]]},

  {"id":"michi","lv":4,"title":"michi ni mayotte","en":"Getting lost","s":[
    ["kinou, hajimete no machi de michi ni mayoimashita.","Yesterday I got lost in a town I'd never been to.","昨日、初めての町で道に迷いました。","きのう、はじめてのまちでみちにまよいました。"],
    ["sumaho no denchi ga kirete, chizu ga miraremasendeshita.","My phone battery died, so I couldn't look at the map.","スマホの電池が切れて、地図が見られませんでした。","すまほのでんちがきれて、ちずがみられませんでした。"],
    ["chikaku no koban de michi o kikimashita.","I asked for directions at a nearby police box.","近くの交番で道を聞きました。","ちかくのこうばんでみちをききました。"],
    ["omawarisan wa totemo shinsetsu deshita.","The police officer was very kind.","おまわりさんはとても親切でした。","おまわりさんはとてもしんせつでした。"],
    ["\"tsugi no shingou o migi ni magatte, massugu itte kudasai\" to oshiete kuremashita.","He told me, \"Turn right at the next traffic light and go straight.\"","「次の信号を右に曲がって、まっすぐ行ってください」と教えてくれました。","「つぎのしんごうをみぎにまがって、まっすぐいってください」とおしえてくれました。"],
    ["juppun gurai aruitara, hoteru ga miemashita.","After walking about ten minutes, I could see the hotel.","十分ぐらい歩いたら、ホテルが見えました。","じゅっぷんぐらいあるいたら、ほてるがみえました。"],
    ["kondo kara juudenki o motte ikimasu.","From now on I'll bring a charger.","今度から充電器を持って行きます。","こんどからじゅうでんきをもっていきます。"]],
   "q":[["Why couldn't they use the map?",["No signal","The phone battery died","They lost the phone"],1],["Where did they ask for directions?",["At a police box","At a shop","At the station"],0],["Which way at the next traffic light?",["Left","Right","Straight back"],1]]},

  {"id":"ryouri","lv":4,"title":"hajimete no ryouri","en":"Cooking for the first time","s":[
    ["kinou, hajimete karee o tsukutte mimashita.","Yesterday I tried making curry for the first time.","昨日、初めてカレーを作ってみました。","きのう、はじめてかれーをつくってみました。"],
    ["mazu, suupaa de niku to yasai o kaimashita.","First, I bought meat and vegetables at the supermarket.","まず、スーパーで肉と野菜を買いました。","まず、すーぱーでにくとやさいをかいました。"],
    ["ninjin to jagaimo to tamanegi o kirimashita.","I cut carrots, potatoes and onions.","にんじんとじゃがいもと玉ねぎを切りました。","にんじんとじゃがいもとたまねぎをきりました。"],
    ["tamanegi o kitte iru toki, namida ga demashita.","While I was cutting the onions, tears came out.","玉ねぎを切っているとき、涙が出ました。","たまねぎをきっているとき、なみだがでました。"],
    ["sanjuppun gurai nikomimashita.","I simmered it for about thirty minutes.","三十分ぐらい煮込みました。","さんじゅっぷんぐらいにこみました。"],
    ["chotto karasugimashita ga, oishikatta desu.","It was a bit too spicy, but it was tasty.","ちょっと辛すぎましたが、おいしかったです。","ちょっとからすぎましたが、おいしかったです。"],
    ["tsugi wa haha no reshipi de tsukuritai desu.","Next time I want to make it with my mother's recipe.","次は母のレシピで作りたいです。","つぎはははのれしぴでつくりたいです。"]],
   "q":[["What did they cook?",["Ramen","Curry","Sushi"],1],["What made them cry?",["Cutting onions","Burning the pot","The spicy taste"],0],["How did it taste?",["Too sweet but OK","A bit too spicy but tasty","Terrible"],1]]},

  {"id":"arubaito","lv":4,"title":"arubaito","en":"A part-time job","s":[
    ["watashi wa kafe de arubaito o shite imasu.","I have a part-time job at a café.","私はカフェでアルバイトをしています。","わたしはかふぇであるばいとをしています。"],
    ["shuu ni sankai, yuugata kara yoru made hatarakimasu.","I work three times a week, from evening until night.","週に三回、夕方から夜まで働きます。","しゅうにさんかい、ゆうがたからよるまではたらきます。"],
    ["saisho wa keigo ga muzukashikute, yoku machigaemashita.","At first polite speech was hard, and I often made mistakes.","最初は敬語が難しくて、よく間違えました。","さいしょはけいごがむずかしくて、よくまちがえました。"],
    ["demo, tenchou ga yasashiku oshiete kuremashita.","But the manager taught me kindly.","でも、店長が優しく教えてくれました。","でも、てんちょうがやさしくおしえてくれました。"],
    ["ima wa okyakusan to hanasu no ga tanoshii desu.","Now I enjoy talking with customers.","今はお客さんと話すのが楽しいです。","いまはおきゃくさんとはなすのがたのしいです。"],
    ["kyuuryou de atarashii pasokon o kaou to omotte imasu.","I'm thinking of buying a new computer with my pay.","給料で新しいパソコンを買おうと思っています。","きゅうりょうであたらしいぱそこんをかおうとおもっています。"]],
   "q":[["Where do they work?",["A café","A convenience store","A hotel"],0],["How often do they work?",["Every day","Three times a week","Once a week"],1],["What do they plan to buy?",["A phone","A computer","A bicycle"],1]]},

  {"id":"onsen","lv":4,"title":"onsen ryokou","en":"A hot spring trip","s":[
    ["fuyuyasumi ni, kazoku to onsen ni ikimashita.","During winter break I went to a hot spring with my family.","冬休みに、家族と温泉に行きました。","ふゆやすみに、かぞくとおんせんにいきました。"],
    ["ryokan wa yama no naka ni arimashita.","The inn was in the mountains.","旅館は山の中にありました。","りょかんはやまのなかにありました。"],
    ["soto wa yuki ga futte ite, totemo samukatta desu.","Snow was falling outside, and it was very cold.","外は雪が降っていて、とても寒かったです。","そとはゆきがふっていて、とてもさむかったです。"],
    ["demo, rotenburo wa atatakakute, kimochi ga yokatta desu.","But the outdoor bath was warm and felt good.","でも、露天風呂は温かくて、気持ちがよかったです。","でも、ろてんぶろはあたたかくて、きもちがよかったです。"],
    ["yuushoku ni wa sakana ya yasai no ryouri ga takusan demashita.","For dinner, lots of fish and vegetable dishes were served.","夕食には魚や野菜の料理がたくさん出ました。","ゆうしょくにはさかなややさいのりょうりがたくさんでました。"],
    ["yukata o kite, tatami no heya de nemashita.","I wore a yukata and slept in a tatami room.","浴衣を着て、畳の部屋で寝ました。","ゆかたをきて、たたみのへやでねました。"],
    ["mata itsuka ikitai to omoimasu.","I'd like to go again someday.","またいつか行きたいと思います。","またいつかいきたいとおもいます。"]],
   "q":[["Where was the inn?",["By the sea","In the mountains","In a big city"],1],["What was the weather like?",["Hot and sunny","Snowing and cold","Rainy"],1],["Where did they sleep?",["In a bed","In a tatami room","In a tent"],1]]},

  {"id":"densha","lv":4,"title":"densha ga okureta hi","en":"The day the train was late","s":[
    ["kesa, jiko de densha ga okuremashita.","This morning the train was late because of an accident.","今朝、事故で電車が遅れました。","けさ、じこででんしゃがおくれました。"],
    ["eki ni wa hito ga ippai de, hairenakatta desu.","The station was full of people, and I couldn't get in.","駅には人がいっぱいで、入れなかったです。","えきにはひとがいっぱいで、はいれなかったです。"],
    ["kaisha ni denwa shite, okureru to tsutaemashita.","I called the office and told them I'd be late.","会社に電話して、遅れると伝えました。","かいしゃにでんわして、おくれるとつたえました。"],
    ["basu de ikou to shimashita ga, basu mo konde imashita.","I tried to go by bus, but the bus was crowded too.","バスで行こうとしましたが、バスも混んでいました。","ばすでいこうとしましたが、ばすもこんでいました。"],
    ["kekkyoku, ichijikan okurete kaisha ni tsukimashita.","In the end, I arrived at work an hour late.","結局、一時間遅れて会社に着きました。","けっきょく、いちじかんおくれてかいしゃにつきました。"],
    ["eki de chien shoumeisho o moratte okimashita.","I got a delay certificate at the station, just in case.","駅で遅延証明書をもらっておきました。","えきでちえんしょうめいしょをもらっておきました。"],
    ["ashita wa sukoshi hayaku ie o demasu.","Tomorrow I'll leave home a little earlier.","明日は少し早く家を出ます。","あしたはすこしはやくいえをでます。"]],
   "q":[["Why was the train late?",["Snow","An accident","A strike"],1],["How late did they arrive?",["Ten minutes","Thirty minutes","One hour"],2],["What did they get at the station?",["A refund","A delay certificate","A new ticket"],1]]},

  {"id":"matsuri","lv":4,"title":"natsumatsuri","en":"The summer festival","s":[
    ["hachigatsu ni, jinja de natsumatsuri ga arimashita.","In August there was a summer festival at the shrine.","八月に、神社で夏祭りがありました。","はちがつに、じんじゃでなつまつりがありました。"],
    ["tomodachi to yukata o kite ikimashita.","I went with a friend, wearing yukata.","友達と浴衣を着て行きました。","ともだちとゆかたをきていきました。"],
    ["yatai de yakisoba to kakigoori o kaimashita.","At the food stalls we bought yakisoba and shaved ice.","屋台で焼きそばとかき氷を買いました。","やたいでやきそばとかきごおりをかいました。"],
    ["kingyo sukui o yatte mimashita ga, zenzen toremasendeshita.","I tried goldfish scooping, but I didn't catch any at all.","金魚すくいをやってみましたが、全然取れませんでした。","きんぎょすくいをやってみましたが、ぜんぜんとれませんでした。"],
    ["yoru kuji ni hanabi ga hajimarimashita.","At nine at night the fireworks started.","夜九時に花火が始まりました。","よるくじにはなびがはじまりました。"],
    ["sora ga iroiro na iro de kagayaite, hontou ni kirei deshita.","The sky shone in many colors, and it was really beautiful.","空がいろいろな色で輝いて、本当にきれいでした。","そらがいろいろないろでかがやいて、ほんとうにきれいでした。"],
    ["rainen mo issho ni ikou to yakusoku shimashita.","We promised to go together next year too.","来年も一緒に行こうと約束しました。","らいねんもいっしょにいこうとやくそくしました。"]],
   "q":[["Where was the festival?",["At a school","At a shrine","At the beach"],1],["How many goldfish did they catch?",["None","One","Lots"],0],["When did the fireworks start?",["7 p.m.","8 p.m.","9 p.m."],2]]}
);
