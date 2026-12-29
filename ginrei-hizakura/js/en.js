'use strict';
{
  const K = 'gh-lang', get = () => { try { return localStorage.getItem(K); } catch (e) { return null; } }, q = /[?&]lang=(en|ja)/.exec(location.search);
  if (q) try { localStorage.setItem(K, q[1]); } catch (e) {}
  const L = window.GLANG = q ? q[1] : get() || (/^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en');
  const KV = 'gh-voice', qv = /[?&]voice=(en|ja)/.exec(location.search); if (qv) try { localStorage.setItem(KV, qv[1]); } catch (e) {}
  { let v = null; try { v = localStorage.getItem(KV); } catch (e) {} window.GVOX = qv ? qv[1] : v === 'en' || v === 'ja' ? v : L; }
  const D = new Map(`
銀鈴緋桜|Silver Bell, Crimson Sakura
銀鈴緋桜 三体のボス|Silver Bell, Crimson Sakura
アイリス|Iris
アイリス・ミラリア|Iris Miraria
ザイラス|Zairus
ここね|Kokone
桜守ここね|Kokone Sakuramori
ゾルダー兵|Trooper
ガラン|Garan
ゾルダー|Zolder
レグナート|Regnart
骸桜の大鎧 ガラン|Garan, the Hollow Blossom
緑鋼の重装機 ゾルダー|Zolder, the Green Steel Titan
黒鐘の巨人|Bell Giant
黒鐘の巨人 レグナート|Regnart, Giant of the Black Bell
枯れた桜に憑かれた、主なき大鎧|A masterless armor, haunted by a dead sakura
吹雪を割って降り立つ、緑鋼の重装機|A green steel war machine, down through the blizzard
大聖堂に棲む、黒鐘の巨人|The black bell giant that haunts the cathedral
夕暮れの神苑に眠る、骸桜の大鎧。|A hollow armor sleeps in the shrine garden at dusk.
四人で挑む、もうひとつの戦い。| Four fighters. One more battle.
吹雪の広場へ降り立つ、緑鋼の重装機。|A green steel titan lands in a plaza of blowing snow.
四人で挑む、鋼との戦い。| Four fighters against a wall of steel.
雪の大聖堂に鳴る、弔いの黒鐘。|A black funeral bell tolls in the snowbound cathedral.
四人で挑む、黒鐘の巨人との一戦。| Four fighters against the giant of the bell.
アイリス、ザイラス、ここね、ゾルダー兵。|Iris, Zairus, Kokone, and a Zolder Trooper.
難しさ|Difficulty
やさしい|Easy
ふつう|Normal
きびしい|Hard
相手|Opponent
攻撃|Attack
通常攻撃|Attack
近接四十連|40-hit chains
近接四十連・遠距離三十連|40 melee / 30 ranged chains
術技中心|Skill focus
最初に操作|Start as
する仲間(戦闘中も交代できます)| (you can swap in battle)
戦いを始める|Start Battle
おまかせで観る|Watch Auto Battle
操作方法|Controls
設定|Settings
光が激しく明滅する場面があります。苦手な方は、設定で「画面の揺れと閃光」を切ってください。|This game contains flashing lights. If you are sensitive to them, turn off "Screen shake and flashes" in Settings.
動作|Action
キーとマウス|Keyboard & Mouse
パッド|Gamepad
移動|Move
WASD / 矢印|WASD / Arrows
左スティック|Left stick
近接攻撃(押し続けると四十手まで)|Melee (hold to chain up to 40)
遠距離攻撃(押し続けると三十手まで)|Ranged (hold to chain up to 30)
左クリック / J|Left click / J
F / 中クリック|F / Middle click
技(向きで四種)|Skill (4, by direction)
右クリック / K +方向|Right click / K + direction
Y +方向|Y + direction
ステップ|Dodge step
防御|Guard
Shift / L を長押し|Hold Shift / L
B / LB を長押し|Hold B / LB
LB を長押し|Hold LB
奥義|Ultimate
連携奥義|Team Ultimate
道具で回復|Use healing item
操作する仲間を替える|Swap character
操作する仲間を交代|Swap character
1 2 3 4 / Tab / ホイール|1 2 3 4 / Tab / Wheel
十字 左右|D-pad left / right
作戦を替える|Change tactics
十字 上下|D-pad up / down
全員おまかせ|Full auto
一時停止|Pause
通常攻撃を当てると気力が戻ります。|Landing attacks restores SP.
気力で技を出し、通常攻撃から技へ、技から技へとつなげます。| Spend SP on skills, and link attacks into skills and skills into more skills.
技は四種類|Each fighter has four skills
。技のボタンを押すときの向きで変わります(何も押さない、上、左右、下)。|. The direction you hold picks which one you use (none, up, side, down).
菱形の印|The diamonds
は連携できる残りの数です。手を止めると戻ります。| show how many more moves you can link. They refill when you pause.
は技に使います。通常攻撃をつなげると戻ります。| are spent on skills. Chaining attacks refills them.
近接攻撃は四十手、遠距離攻撃は三十手|Melee chains run 40 moves and ranged chains run 30
まで、順に違う技がつながります。技、回避、防御をはさんでも、手を止めても、それぞれ次の手から続きます。近接の20・30・40手目と、遠距離の20・30手目は大技で、出している間は攻撃を受けません。|, every one different. Use a skill, dodge, guard or simply stop: each chain picks up where you left off. Melee moves 20, 30 and 40 and ranged moves 20 and 30 are finishers, and nothing can hit you during them.
赤い予兆が満ちる瞬間|Attacks land the moment a red warning fills up
に攻撃が来ます。ステップでかわすか、直前に防御すると、気力と奥義がたまります。|. Step away or guard at the last instant to gain SP and Ultimate charge.
は、顔の下の線が満ちると使えます。操作中の仲間がまだなら、満ちている仲間が放ちます。| is ready when the line under a portrait is full. If yours is not, a teammate who is ready will use theirs.
は、右上の線が満ちていて巨人が体勢を崩したとき、四人そろっていれば出せます。| needs a full gauge at the top right, a staggered boss, and all four fighters standing.
閉じる|Close
音楽|Music
効果音|Sound effects
声|Voices
画質|Graphics
自動|Auto
カメラ|Camera
後ろ|Behind
引き|Wide
横|Side
前|Front
カメラを切り替える|Change camera
ロック|Lock-on
ロックを切り替える|Toggle lock-on
敵をロックする|Lock on to the enemy
敵のロックを入れる・外す|Lock-on / free camera
ロック 入: カメラが相手を追います|Lock-on: the camera follows the enemy
ロック 切: 画面を引いて見まわせます|Free camera: drag the screen to look around
ロック 切: マウスか右スティックで見まわせます|Free camera: look with the mouse or right stick
ズーム|Zoom
ズームを切り替える|Change zoom
Z / 画面を二本指で|Z / Pinch the screen
設定から|In Settings
敵|Enemy
ロックを外してマウス、画面を指で引く|Mouse (lock-on off), or drag the screen
左スティック押し込み|Press left stick
右スティック押し込み|Press right stick
見まわす|Look around
画面を指で引く|Drag on the screen
右スティック|Right stick
高い|High
標準|Medium
軽い|Low
とても軽い(開き直します)|Lightest (reloads the game)
軽い版にする|Switch to Light Version
ふつうの版にする|Switch to Standard Version
動きが重いときは、軽い版へ|Running slowly? Try the Light Version
画面の揺れと閃光|Screen shake and flashes
戦いに戻る|Back to Battle
最初からやり直す|Restart
タイトルへ|Title Screen
四人とも、倒れてしまった|All four have fallen
もう一度挑む|Try Again
もう一度戦う|Fight Again
鐘は、鳴りやんだ|The bell has fallen silent
鋼は、雪に沈黙した|Steel lies silent in the snow
桜は、静かに眠った|The sakura sleeps at last
演出をとばす|Skip
ゲーム画面|Game screen
連撃|HITS
技|Skill
回復|Heal
回避|Dodge
遠距離|Ranged
近接|Melee
交代|Swap
J / 左クリック|J / Left click
K / 右クリック|K / Right click
1〜4 / Tab / ホイール|1-4 / Tab / Wheel
気力|SP
戦闘不能|K.O.
操作中|YOU
作戦|Tactics
入|On
切|Off
攻めていこう|All-out attack
身を守ろう|Play it safe
回復を優先|Healing first
雪割りの雫|Snowmelt Drop
目覚めの鈴|Waking Bell
奥義が使える|Ultimate ready!
気力が足りない|Not enough SP
連携が続かない|No links left
奥義はまだ使えない|Ultimate not ready
道具が使えない|Can't use an item
体勢を崩した！|Staggered!
鐘が赤く灼ける|The bell burns red
動力炉が赤熱する|The reactor glows red
骸桜が狂い咲く|The hollow blossom runs wild
操作を交代|Control swapped
見切り|Perfect dodge
見事な防御|Perfect guard
に交代| takes over
顔の札か「交代」で、操作する仲間を切り替え|Tap a portrait or Swap to change fighters
1〜4 か Tab で、操作する仲間を切り替え|Press 1-4 or Tab to change fighters
次は|Next
遠距離 次は|Ranged, next
討伐時間|Clear time
最大連撃|Max hits
一番の働き|MVP
読み込んでいます|Loading
組み立てています|Setting things up
読み直しています|Reloading
大聖堂に雪を積もらせています|Preparing the arena
神苑に桜を咲かせています|Coaxing the sakura into bloom
広場に吹雪を呼んでいます|Calling a blizzard to the plaza
火の粉を起こしています|Kindling the embers
灯籠に火を入れています|Lighting the lanterns
黒鐘を鋳造しています|Waking the enemy
大鎧の緒を結んでいます|Lacing up the great armor
重装機に油を差しています|Oiling the war machine
鈴を鳴らしています|Tuning the bells
柏手を打っています|Clapping twice in prayer
動力炉に火を入れています|Firing up the reactor
アイリスを呼んでいます|Calling Iris
ザイラスを呼んでいます|Calling Zairus
ここねを起こしています|Waking Kokone
札に願いを書いています|Writing wishes on talismans
ゾルダー兵を整列させています|Lining up the Trooper
舞台を整えています|Setting the stage
顔を写しています|Taking portraits
声を用意しています|Preparing the voices
光を準備しています|Preparing the lights
舞台を組み立てています|Building the stage
読み込みに失敗しました。ページを開き直してください。|Loading failed. Please reload the page.
描画が止まりました。ページを開き直すと、軽い設定で始まります。|Rendering stopped. Reload the page to start again with lighter settings.
この環境では3D描画(WebGL2)を使えないため、遊べません。別のブラウザでお試しください。|This game needs 3D graphics (WebGL2), which is not available here. Please try another browser.
ブラウザの版が古いため、遊べません。iPhone・iPad は iOS 16.4 以上の Safari、ほかは最新の Chrome か Edge でお試しください。|This browser is too old to run the game. Please use Safari on iOS 16.4 or later, or the latest Chrome or Edge.
このブラウザは3D描画(WebGL2)が止まっています。ブラウザの設定で「グラフィック アクセラレーション」を入にして開き直すか、別のブラウザでお試しください。|3D graphics (WebGL2) are turned off in this browser. Turn on graphics acceleration in its settings and reopen it, or try another browser.
読み込みに失敗しました。通信のよい所で、ページを開き直してください。|Loading failed. Please reload the page where your connection is stable.
ゲームひろばへ|More Games
百花繚乱|Hundred Flowers in Full Riot
銀鈴|Silver Bell
覇道・緋月天断|Crimson Moon, Heaven Sunder
大封印・夢見桜|Grand Seal: Dreaming Sakura
一斉射撃|All Guns Blazing
桜閃|Sakura Flash
雪月一閃|Snowmoon Slash
鈴花|Bellflower
剣陣|Sword Formation
緋十字|Scarlet Cross
緋大波|Scarlet Tidal Wave
地裂き・緋柱|Earthsplitter Pillar
緋の雨|Scarlet Rain
花結界|Flower Ward
桜封陣|Sakura Seal
八重札|Eightfold Talismans
癒しの鈴音|Healing Chime
長連射|Long Burst
束投げ|Bundle Toss
貫通弾|Piercing Round
榴弾の雨|Grenade Rain
鎧砕き|Armor Breaker
大太刀・散らし薙ぎ|Odachi: Scattering Sweep
三連・鎧砕き|Triple Armor Breaker
唐竹割り|Bamboo Splitter
居合・花断ち|Iai: Blossom Cutter
柏手・散華の輪|Ring of Falling Petals
具足駆け|Armored Charge
鬼火灯籠|Ghostfire Lanterns
骸根|Hollow Roots
骸合わせ|Hollow Clap
枝垂れ太刀|Weeping Blade
満開・骸桜|Full Bloom: Hollow Blossom
鋼拳突き|Steel Fist
銃床薙ぎ|Stock Sweep
三段制圧|Triple Suppression
重装突進|Armored Rush
徹甲連射|Armor-Piercing Burst
強襲降下|Assault Drop
一斉誘導弾|Homing Missile Salvo
掃射熱線|Sweeping Heat Ray
突撃降下|Dive Assault
全弾解放|Full Arsenal
黒鐘落とし|Black Bell Drop
薙ぎ払い|Sweep
三連黒鐘|Triple Black Bell
弔いの鐘|Funeral Toll
巨体突進|Giant's Charge
鈴火|Bellfire
合わせ鐘|Bell Clap
鐘の雨|Rain of Bells
双つの熱線|Twin Heat Rays
双腕砕き|Twin Arm Crush
終わりの鐘|The Final Toll
昇月|Rising Moon
燕返し|Swallow Return
百花|Hundred Flowers
千鈴万華|Thousand-Bell Kaleidoscope
月落|Moonfall
掌鈴|Palm Bell
風車|Pinwheel
天落突|Skyfall Thrust
花車|Flower Wheel
影鈴|Shadow Bell
逆風|Headwind
星紋|Star Crest
大輪|Great Bloom
雪華|Snow Crystal
双燕|Twin Swallows
剣山|Mountain of Swords
輪舞|Rondo
驟雨|Cloudburst
氷華砕き|Ice Flower Shatter
鳴神|Thundergod
胡蝶|Butterfly
銀蛇|Silver Serpent
六花|Six-Petal Snow
花鳥風月|Beauties of Nature
花嵐|Petal Storm
翔び矢|Soaring Arrow
流星|Shooting Star
鈴輪|Bell Ring
双月|Twin Moons
八重鈴|Eightfold Bells
幻剣|Phantom Blade
地剣|Earth Blade
大三日月|Great Crescent
百矢|Hundred Arrows
万鈴一矢|Ten Thousand Bells, One Arrow
渦月|Whirling Moon
光条|Light Ray
鈴打ち|Bell Strike
鈴花火|Bell Fireworks
影写し|Shadow Double
氷上射ち|Glacier Shot
鈴の音|Sound of Bells
乱れ月|Scattered Moon
天弓星落|Heaven Bow, Falling Stars
抜き緋|Scarlet Draw
返し緋|Scarlet Return
立ち昇り|Ascent
兜割り|Helm Splitter
一文字突き|Straight Thrust
柄頭|Pommel Strike
軍靴|Iron Boot
外套返し|Cloak Turn
地走り緋|Ground Scarlet
旋風|Whirlwind
草薙ぎ|Grass Cutter
廻り袈裟|Turning Slash
飛燕|Flying Swallow
緋車輪|Scarlet Wheel
影抜き|Shadow Slip
背刃|Backblade
影縫い|Shadow Stitch
三影|Three Shadows
緋閃・千影断|Scarlet Flash: Thousand Shadows
胴薙ぎ|Waist Cut
肩当て|Shoulder Check
天落とし|Sky Drop
引き抜き|Wrench Free
剣従え|Blade Command
挟み剣|Pincer Blades
二刀乱れ|Twin Blade Frenzy
二刀車|Twin Blade Wheel
剣陣・緋牢|Sword Array: Scarlet Cage
打ち上げ|Launcher
空二連|Aerial Double
宙返り斬り|Somersault Slash
踵落とし|Axe Kick
流星突き|Meteor Thrust
霞返し|Mist Return
五月雨突き|Early Summer Rain
吊るし斬り|Hanging Cut
無音|Silence
緋波|Scarlet Wave
返し波|Returning Wave
縦波|Vertical Wave
双波|Twin Waves
投げ剣|Thrown Blade
三つ剣|Three Blades
剣舞い|Blade Dance
回し投げ|Spinning Throw
地走り|Ground Runner
突き立て|Planted Blade
踏み鳴らし|Stomp
十字走り|Cross Runner
緋柱列|Scarlet Pillar Row
遠当て|Distant Strike
連ね突き|Chain Thrust
螺旋突き|Spiral Thrust
槍投げ|Spear Throw
緋槍・天穿ち|Scarlet Spear: Skypiercer
影走り|Shadow Run
影十字|Shadow Cross
退き緋|Scarlet Retreat
空剣|Empty Blade
影の軍勢|Army of Shadows
月輪|Moon Disc
剣の柵|Blade Fence
逆さ雨|Upside-Down Rain
剣渦|Blade Vortex
緋天・万剣葬|Scarlet Sky: Burial of Ten Thousand Blades
縮地|Flash Step
影かわし|Shadow Dodge
間合い取り|Spacing
足拍子|Foot Beat
風ぐるま|Pinwheel
おじぎ|Little Bow
扇びらき|Opening Fan
大鐘・ねむり告げ|Great Bell: Bedtime
ねむり告げ|Bedtime
水すべり|Water Slide
水すくい|Water Scoop
うたかた|Bubbles
水鏡の分け身|Mirror-Water Double
睡蓮・うたたね咲き|Water Lily: Drowsy Bloom
うたたね咲き|Drowsy Bloom
ぽふん枕|Fluffy Pillow
糸くり|Thread Spinner
ゆらり提灯|Swaying Lantern
藤すだれ|Wisteria Curtain
注連縄くくり|Sacred Rope Bind
手の鳴るほうへ|Follow the Clapping
狐火まねき|Foxfire Call
大札たおし|Big Talisman Topple
札ばしご|Talisman Ladder
千本鳥居・宵参り|Thousand Gates: Evening Visit
宵参り|Evening Visit
お掃除|Tidying Up
つらら琴|Icicle Harp
残り香|Lingering Scent
星ねがい|Wish on a Star
雪月花|Snow, Moon, Flowers
千羽鶴|Thousand Cranes
五つ鏡|Five Mirrors
夢渡り|Dream Crossing
ちょん|Boop
五色神楽・千夜結び|Five-Color Kagura: Thousand Nights
千夜結び|Thousand Nights
鈴の輪|Ring of Bells
袖の蝶|Sleeve Butterflies
しとしと札|Drizzling Talismans
戻り札|Returning Talisman
星縫い|Star Stitch
三日月ながし|Drifting Crescent
こだま札|Echo Talisman
ねじり蝶|Twisting Butterfly
うしろの正面|Who's Behind You?
千札・金つむじ|Thousand Talismans: Golden Whirl
金つむじ|Golden Whirl
水切り札|Skipping Talisman
鈴のしずく|Bell Droplets
花いかだ|Petal Raft
水底の蝶|Butterfly of the Deep
大揚羽・千の夢路|Great Swallowtail: Thousand Dreams
千の夢路|Thousand Dreams
月の輪くぐり|Through the Moon Ring
影ぬい|Shadow Sewing
うしろ手札|Behind-the-Back Talisman
夢とじ|Dream Binding
鈴の封環|Bell Seal Ring
札ぐるま|Talisman Wheel
花あらし|Flower Storm
月の弓|Moon Bow
夢の息吹|Breath of Dreams
夢絵巻・大封緘|Dream Scroll: Great Seal
大封緘|Great Seal
袖はらい|Sleeve Sweep
袖すくい|Sleeve Scoop
こっくり|Nodding Off
花まわり|Flower Twirl
千鳥足|Tipsy Steps
袖かぶせ|Sleeve Cover
ねむり独楽|Sleepy Top
鈴ふり|Bell Shake
札とばし|Talisman Toss
ひらり札|Fluttering Talisman
まどろみ札|Slumber Talisman
舞い札|Dancing Talismans
胡蝶封じ|Butterfly Seal
まどろみ|Slumber
夢幻神楽・月の揺り籠|Dream Kagura: Moon Cradle
月の揺り籠|Moon Cradle
すべり寄り|Glide In
ふらり|Sway
おやすみなさい|Good Night
封印、完了|Seal Complete
床尾打ち|Stock Strike
返し打ち|Backhand Strike
突き上げ|Uppercut
銃口突き|Muzzle Jab
零距離連射|Point-Blank Burst
前蹴り|Front Kick
膝蹴り|Knee Strike
回し蹴り|Roundhouse Kick
蹴り上げ対空射撃|Kick-Up Flak
横殴り|Side Swing
返し殴り|Return Swing
大回転|Big Spin
脳天割り|Skull Cracker
場外打ち|Out of the Park
滑り込み撃ち|Sliding Shot
回り込み背面撃ち|Flanking Shot
宙返り撃ち|Somersault Shot
飛び床尾落とし|Flying Stock Drop
突貫乱打|Reckless Beatdown
左拳打ち|Left Hook
足元転がし|Floor Roller
飛び退き撃ち|Backstep Shot
空中起爆|Airburst
束ね投げ|Bundle Throw
腰だめ前進射|Hip-Fire Advance
払い撃ち|Sweeping Fire
足元崩し|Leg Breaker
回転掃射|Spinning Spray
弾帯放出|Empty the Belt
榴弾直撃|Direct Grenade
駆け込み二連弾|Running Double
爆風跳び|Blast Jump
密着榴弾|Contact Grenade
榴弾六連|Six Grenades
合図突撃|Signal Charge
十字砲火|Crossfire
三段突き上げ|Triple Uppercut
対空斉射|Flak Volley
総員突撃|All Units, Charge!
三点射|Three-Round Burst
横歩き撃ち|Strafing Fire
膝撃ち|Kneeling Shot
切り返し撃ち|Cutback Shot
手投げ弾|Hand Grenade
転がし弾|Rolling Grenade
二連投げ|Double Toss
投げ上げ起爆|High Toss Airburst
小銃榴弾|Rifle Grenade
曲射|Lobbed Shot
横跳び榴弾|Side-Jump Grenade
三連榴弾|Triple Grenade
横飛び撃ち|Diving Shot
伏せ撃ち|Prone Shot
転がり撃ち|Rolling Shot
後ろ宙返り撃ち|Backflip Shot
支援砲撃|Fire Support
狙い撃ち|Aimed Shot
跳弾|Ricochet
振り向き撃ち|Turnaround Shot
足止め撃ち|Pinning Fire
合流掃射|Joint Sweep
交互射撃|Alternating Fire
分隊投擲|Squad Toss
分隊榴弾|Squad Grenades
下がり撃ち|Retreating Fire
弾の入れかえ|Reload
……はじまり、ですね。いきます。|...So it begins. Here I go.
神様……見ていて、ください。|Dear gods... please watch over us.
……来るぞ。気を抜くな。|...Here it comes. Stay sharp.
あの鐘、断てば終わる。それだけだ。|Cut down that bell and it's over. That is all.
大きい……。でも、退きません。|It's huge... but I won't back down.
鈴の音とともに……参ります。|With the sound of the bell... I come.
で、でけぇ……！ い、いや、やってやるぜっ！|It's h-huge...! N-no, I got this!
ザイラス様がいるんだ。負けるはずがねえっ！|We've got Lord Zairus! No way we lose!
やったぞぉっ！ おれたちの勝ちだっ！|We did it! We actually won!
はぁ……生きてる。生きてるぜ、おれ！|Hah... I'm alive. I'm still alive!
終わりました。……みなさん、ご無事ですか？|It's over. ...Is everyone all right?
……また、守れましたね。|...We kept them safe, once again.
……おしまい。ゆっくり、おやすみなさい。|...All done. Sleep well, now.
……悪くない戦いだった。三人とも、な。|...Not a bad fight. All three of you.
借りができたな。……いずれ返す。|I owe you one. ...I'll repay it someday.
この剣で、お相手します。|My blade will be your opponent.
四人なら、きっと勝てます。|The four of us can win this.
前は任せろ。|Leave the front to me.
俺が斬りこむ。続け。|I'll cut us a path. Follow me.
……ふぁ。……起きました。いきます。|...Fwaah. ...I'm awake. Let's go.
四人なら……だいじょうぶ、です。|With four of us... it'll be okay.
援護は任せろっ！|I'll cover you!
四人がかりだ、負ける気がしねえぜっ！|Four on one! No way we lose this!
大きいのが、来ます！|Something big is coming!
大技だ。防げ！|Heavy attack. Guard!
……大きいのが、きます。|...A big one... is coming.
で、でかいのが来るぞぉっ！|B-big one incoming!
ザイラスさん、下がってください！|Zairus, please fall back!
ここねさん、下がってください！|Kokone, please fall back!
兵士さん、下がってください！|Trooper, please fall back!
アイリス、無理をするな。|Iris, don't push yourself.
ここね、無理をするな。|Kokone, don't push yourself.
そこの兵、無理をするな。|You there, trooper. Don't push yourself.
アイリスさん……さがって、ください。|Iris... please, step back.
ザイラスさん……さがって、ください。|Zairus... please, step back.
兵隊さん……さがって、ください。|Mister soldier... please, step back.
アイリスの嬢ちゃん、下がれっ！|Miss Iris, get back!
ザイラス様、お下がりくださいっ！|Lord Zairus, please, get back!
ここねの嬢ちゃん、下がれっ！|Little Kokone, get back!
ザイラスさん！ いま、助けます！|Zairus! I'm coming to help!
ここねさん！ いま、助けます！|Kokone! I'm coming to help!
兵士さん！ いま、助けます！|Trooper! I'm coming to help!
アイリス！ ……まだ終わりじゃない。|Iris! ...It's not over yet.
ここね！ ……まだ終わりじゃない。|Kokone! ...It's not over yet.
立て、ゾルダー兵！ ……まだ終わりじゃない。|On your feet, trooper! ...It's not over yet.
アイリスさん……おきて、ください。|Iris... please, wake up.
ザイラスさん……おきて、ください。|Zairus... please, wake up.
兵隊さん……おきて、ください。|Mister soldier... please, wake up.
アイリスの嬢ちゃん！ 待ってろ、いま行くっ！|Miss Iris! Hang on, I'm coming!
ザ、ザイラス様ぁっ！？|L-Lord Zairus!?
ここねの嬢ちゃん！ 待ってろ、いま行くっ！|Little Kokone! Hang on, I'm coming!
ここからが、本番です……！|This is where it gets serious...!
……ようやく本気か。面白い。|...Serious at last? Interesting.
熱が上がった。間合いを読み直せ。|It's heating up. Rethink your distance.
お、おい、本気になったぞ、あいつ！？|H-hey, I think it's mad now!
あちちっ！ な、なんだこりゃあっ！？|Hot, hot! What the heck is this!?
崩れました……！|It's off balance...!
今です！|Now!
隙だ。畳みかけるぞ！|An opening. Press the attack!
倒れたな。――逃さん。|It's down. You won't get away.
いまなら……結べます。|Now... I can bind it.
ふらふら、ですね。|It's all wobbly.
倒れたぞっ！ 撃て、撃てぇっ！|It's down! Fire, fire!
いまだっ！ ありったけ、ぶちこめぇっ！|Now! Give it everything we've got!
ありがとうございます、ここねさん！|Thank you, Kokone!
……ふぅ。もう、平気です。|...Phew. I'm all right now.
……助かる。|...Much obliged.
礼は後だ。|Thanks can wait.
お、おう……ありがとよっ！|O-oh... thanks!
助かったぜ、嬢ちゃんっ！|You saved my hide, little miss!
押しています。このまま行きましょう！|We have the upper hand. Keep going!
悪くない流れだ。|It's going our way.
刃が通る。続けろ。|The blade bites. Keep at it.
あと少しです！|Just a little more!
いけるっ、いけるぞぉっ！|We can do this! We can do this!
効いてる、効いてるぜっ！|It's working! It's really working!
これを、使ってください！|Here, please use this!
使え。|Use it.
受け取れ。|Take it.
……どうぞ、です。|...Here you go.
ほらよ、使えっ！|Here, use this!
受け取れぇっ！|Catch!
わたしたちの力を……ひとつに！|Let our strength... become one!
みんなの音を……ひとつに。|Everyone's sounds... into one.
百花繚乱！|Hundred Flowers, bloom!
おれの弾も、持っていけぇっ！|Take my bullets too!
俺が断つ！|I'll cut it down!
……っ。|...Tch.
くっ……！|Ngh...!
……やるな。|...Not bad.
……不覚。|...Careless of me.
……借りは返す。|...I'll pay you back for that.
覇道――緋月天断。|Crimson Moon... Heaven Sunder.
ぐあっ！|Gwah!
いってぇっ！|Oww!
くっそぅ……！|Damn it...!
ヴァルガ様ぁぁっ……！|Lord Vargaaa...!
ま、まだまだぁっ！|I-I'm not done yet!
帝国の意地だっ！|This is the Empire's pride!
おまえら、出番だっ！|You're up, boys!
この桜、昔は……きれいだったんです。|This sakura used to be... so beautiful.
また咲かせましょう。わたしたちで。|Then let's make it bloom again. Together.
ザイラス様っ、おばけって斬れるんすかっ！？|Lord Zairus, can you even cut a ghost!?
斬れる。……たぶんな。|You can. ...Probably.
た、たぶんっ！？|P-probably!?
終わったら花見だっ！ 飯だっ、酒だぁっ！|After this, we party under the blossoms! Food! Drinks!
……おだんごも、ありますか？|...Will there be dumplings, too?
おうっ、山ほど食わせてやるぜっ！|You bet! I'll buy you a mountain of 'em!
アイリス、踏みこみが深くなったな。|Iris, your lunges have grown deeper.
ザイラスさんの背中を、見ていますから！|That's because I've been watching you!
……ふん。よそ見をするな。|...Hmph. Eyes on the enemy.
……ふぁ。花びら、あったかい……。|...Fwaah. The petals are so warm...
た、弾が減ってきたぞぉっ！|I-I'm running low on ammo!
なら、殴れ。|Then hit it.
は、はいっ、ザイラス様ぁっ！|Y-yes sir, Lord Zairus!
遠くからでも、鈴は届きます！|My bell can reach you from afar!
お札も……とどき、ます。|My talismans... reach far, too.
弾だって、負けてねえぞっ！|My bullets reach even farther!
いい太刀筋だ。名のある武人だったのだろう。|Fine swordsmanship. A warrior of some renown, no doubt.
だからこそ、眠らせてあげたいんです。|That's why I want to let him rest.
ああ。……同感だ。|Yes. ...I agree.
嬢ちゃんたち、怖くねえのかよっ！？|Aren't you girls scared!?
怖いです。でも、ひとりじゃありませんから！|I am. But I'm not alone!
……へいき、です。みんな、いるので。|...I'm fine. Everyone's here.
か、かっこいいじゃねえかっ……！|N-now that's cool...!
花の声……すこし、明るく、なりました。|The flowers' voices... sound a little brighter.
……聞こえるのか。|...You can hear them?
はい。……ありがとう、って。|Yes. ...They said thank you.
みなさん、息を合わせましょう！|Everyone, let's move as one!
合わせるのは、おまえたちだ。|You three match me.
そりゃねえっすよ、ザイラス様ぁっ！|Aw, come on, Lord Zairus!
夜桜ってやつか……？ 全然、風流じゃねえっ！|Sakura by night, huh...? This ain't romantic at all!
ほんとうは……静かで、きれい、なんです。|It's really... quiet and pretty.
あと、もう少しです！|Just a little longer!
最後まで気を抜くな。|Don't let up until it's over.
ここまで来て、負けてたまるかよぉっ！|We're not losing now, not after all this!
ゾルダー兵、いい射撃だ。|Good shooting, trooper.
ほ、褒められたぁっ！？ うおぉぉっ！|H-he praised me!? Woohoo!
お、おれのゾルダーっ！？ なんで動いてんだよぉっ！？|M-my Zolder!? Why is it moving!?
だ、誰も乗ってねえのに、動いてやがるっ！|N-nobody's in it, and it's still moving!
……緑の、巨人さん。ひとりで、動いてます。|...Mister Green Giant. It's moving all by itself.
帝国の重装機か。……主のいない機体に、後れは取らん。|An imperial war machine. ...I won't lose to an empty shell.
誰も、乗っていないんですね。なら……止めるだけです！|There's no one inside. Then... we just have to stop it!
しゅ、修理代……おれが払うのかよぉっ！？|D-do I have to pay for the repairs!?
……やっと、静かになりましたね。|...It's quiet at last.
……おつかれさま、でした。おやすみ、なさい。|...You worked hard. Good night.
……よく整備された、いい機体だった。|...A fine machine. Well cared for.
みなさん、足もとに気をつけて！|Everyone, watch your footing!
……お札、貼るところ、たくさん、あります。|...So many places to stick my talismans.
脚を狙え。倒せば止まる。|Aim for the legs. Topple it and it stops.
おいっ、持ち主の言うこと聞けぇっ！|Hey! Listen to your owner!
動力が、高まっています……来ます！|Its power is rising... here it comes!
……熱い風が、来ます。よけて。|...A hot wind is coming. Move.
出力を上げたか。備えろ！|It raised its output. Brace yourselves!
やべえっ、全弾撃つ気だぞぉっ！|Oh no, it's gonna fire everything!
熱い……！ 装甲が、赤く焼けています！|So hot...! Its armor is glowing red!
……怒って、ます。さっきより、ずっと。|...It's angry. Much more than before.
炉に火が入ったな。……ここからだ。|The reactor is lit. ...Now it begins.
あ、熱いっ！ 炉が焼けちまうぞぉっ！|H-hot! The reactor's gonna melt!
動きが、止まりました！ 今です！|It stopped moving! Now!
……ころんだ。いま、です。|...It fell over. Now.
膝が落ちた。――胸を貫け！|It's on its knees. Pierce the chest!
こけたぞっ！ い、今のうちだぁっ！|It tripped! N-now's our chance!
装甲が、はがれてきました！|Its armor is coming off!
……きしむ音。もう、すこし。|...It's creaking. A little more.
装甲が割れた。続けろ。|The armor cracked. Keep going.
ああぁっ、おれの塗装がぁっ！|Aaah, my paint job!
修理代、いくらすんだよぉっ！？|How much is this gonna cost me!?
考えるな。撃て。|Don't think. Shoot.
ひでえっ！|That's cold!
……桃色の、目。かわいい、です。|...Pink eyes. It's cute.
わ、わかるかっ！？ 嬢ちゃん、見る目あるぜっ！|Y-you get it!? You've got a good eye, little miss!
兵士さん、弱点はどこですか？|Trooper, where is its weak point?
ひ、ひざの裏だっ！ でも、壊さねえでくれぇっ！|B-behind the knees! But please don't break it!
無理な注文だな。|That's asking too much.
整備は、行き届いているようだな。|It seems to be well maintained.
へ、へへっ、毎日みがいてますからっ！|Heh heh, I polish it every day!
……だから手強い。|...Which is why it's tough.
まるで、怒っているみたい……。|It almost seems angry...
……さみしかった、のかも。|...Maybe it was lonely.
わ、悪かったよっ！ 帰ったら、油さしてやるからなぁっ！|I-I'm sorry! I'll oil you when we get home!
……鐘の音。……ねむく、なります。|...The bell. ...It makes me sleepy.
ここねさん、寝ちゃだめです！|Kokone, don't fall asleep!
……おきて、ます。|...I'm awake.
耳が、割れちまうよぉっ！|My ears are gonna burst!
なら、黙らせるぞ。|Then we silence it.
お、おうっ！ ……じゃねえ、はいっ！|Y-yeah! ...I mean, yes sir!
この鐘は、誰かを弔うためのものだったはずです。|This bell must have been made to mourn someone.
ならば、眠らせてやれ。それが弔いだ。|Then let it sleep. That is its funeral.
はい！ 終わらせましょう！|Yes! Let's end this!
……雪。つめたくて、きれい、です。|...Snow. It's cold, and pretty.
見とれてる場合かよぉっ！|This is no time to stare!
鐘が焼けている。割れる時は近い。|The bell is burning. It will crack soon.
は、早く割れてくれぇっ！|H-hurry up and break already!
……去れ。……ここは、桜の墓。|...Leave. ...This is the grave of the sakura.
……花は……散らぬ。|...The flowers... shall not fall.
……咲け。咲き……狂えぇっ！|...Bloom. Bloom... and go mad!
骸と、なれ……！|Become... a husk!
……ぐ、おお……。|...Gr, ooh...
……まだ……散らぬ。|...Not yet... shall they fall.
……ああ。……春が……来る。|...Ah. ...Spring... is coming.
この桜……泣いて、います。|This sakura... is crying.
枯れた桜が……鎧を、着ているんです。|A withered sakura... is wearing the armor.
中身のない鎧か。……ならば、根を断つまでだ。|An empty suit of armor. ...Then I'll cut it at the root.
見事な枝ぶりだ。……惜しいが、斬る。|Magnificent branches. ...A shame, but I'll cut them down.
よ、鎧が……ひとりでに動いてやがるっ！？|Th-that armor... it's moving on its own!?
な、中は空っぽじゃねえかっ！ おばけかよぉっ！|Th-there's nobody in there! Is it a ghost!?
悲しい音がします。……鎮めて、さしあげましょう。|I hear a sorrowful sound. ...Let us bring it peace.
この花を、もう泣かせはしません。|I won't let these flowers cry anymore.
へへっ……。帰ったら、花見だなっ！|Heheh... When we get back, let's have that flower party!
……おやすみなさい。また、春に。|...Good night. Until spring.
……ちゃんと、咲けました。きれい、です。|...You bloomed so well. It's beautiful.
……散り際は、見事だった。|...You fell beautifully.
桜のために……勝ちましょう！|For the sakura... let's win this!
……いま、ほどいて、あげます。|...I'll set you free now.
太刀は俺が受ける。枝を落とせ。|I'll take the blade. Cut off the branches.
お、おばけなんか、怖くねえぞぉっ！|I-I ain't scared of no ghost!
花びらが、集まって……来ます！|The petals are gathering... here it comes!
……ぜんぶ、咲きます。気をつけて。|...It's all going to bloom. Be careful.
来るぞ。防げ！|Here it comes. Guard!
花びらが、渦を巻いてるぞぉっ！|The petals are swirling!
抜きます……！ 離れて！|It's drawing its blade...! Get away!
……斬られ、ます。離れて。|...It's going to cut. Move away.
居合だ。間合いを外せ！|A quick draw. Break away!
刀を構えたぞっ！ 逃げろぉっ！|It's readying its sword! Run!
花が、燃えています……！|The flowers are burning...!
苦しいんですね。……もう少し、だけ。|You're in pain. ...Just a little longer.
狂い咲きか。……いい。咲き切らせてやる。|A mad bloom. ...Good. Bloom to the very end.
よ、夜になっちまったぞっ！？|I-it's night all of a sudden!?
枝が、ほどけました……！|The branches came undone...!
……いまです。根っこを。|...Now. The roots.
膝をついたな。――根元を狙え！|It's on its knees. Aim for the roots!
ひっくり返ったぞっ！ 撃ちまくれぇっ！|It's flat on its back! Light it up!
花の色が、戻ってきています！|The color is coming back to the flowers!
声が、やわらかく……なりました。|Its voice... has grown gentler.
枝が鈍った。続けろ。|The branches are slowing. Keep going.
見ろよ、花が散ってくぜっ！|Look, the petals are falling!
強化|Upgrades
強化する|Upgrade
最大|Max
鈴のかけら|Bell Shards
与えるダメージ|Damage dealt
体力|Health
四人の体力の上限|Max HP for all four
奥義がたまる速さ|Ultimate gauge speed
回復する量|HP restored
見事な防御が決まる時間|Perfect Guard window
ボスに勝つと、鈴のかけらがもらえます。難しいほど、評価が高いほど多くなり、負けても少しもらえます。|Beat a boss to earn Bell Shards. Harder fights and higher ranks pay more, and you still get a few if you lose.
おまかせで観た戦いは半分です。|Auto Battles pay half.
記録はこのブラウザに残ります。|Progress is saved in this browser.
強化を使って戦う|Use upgrades in battle
ふり直す(全部戻る)|Reset (full refund)
勝利|Victory
評価S|Rank S
評価A|Rank A
評価B|Rank B
はじめての勝利|First win
おまかせは半分|Auto Battle: half
持っている数|You have
`.trim().split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; }));
  const time = (m, s) => +m ? `${+m}m ${s}s` : `${+s}s`, P = [
    [/^読み込んでいます (.+)$/, m => 'Loading ' + m[1]], [/^舞台を整えています (.+)$/, m => 'Setting the stage ' + m[1]], [/^(.+) を呼んでいます$/, m => 'Summoning ' + (tr(m[1]) || m[1])],
    [/^(\d+)回$/, m => m[1]], [/^(\d+)分(\d+)秒$/, m => time(m[1], m[2])], [/^計 (.+)$/, m => 'Total ' + m[1]], [/^／(\d+)手$/, m => ' / ' + m[1]], [/^(.+)を操作$/, m => 'Play as ' + (tr(m[1]) || m[1])],
    [/^(巨人|ゾルダー|ガラン)の残り体力 (\d+)%、戦った時間 (\d+)分(\d+)秒$/, m => `${{ 巨人: 'Regnart', ゾルダー: 'Zolder', ガラン: 'Garan' }[m[1]]} had ${m[2]}% HP left. You fought for ${time(m[3], m[4])}.`],
    [/^(.+) \/ ホイール$/, m => (tr(m[1]) || m[1]) + ' / Wheel']];
  const J = /[ぁ-ヿ一-鿿々〆]/, miss = window.ENMISS = new Set();
  const tr = window.GTR = s => { const t = s.trim(); if (!t) return s; let e = D.get(t); if (e === undefined) for (const [r, f] of P) { const m = r.exec(t); if (m) { e = f(m); break; } } if (e === undefined) { if (J.test(t)) miss.add(t); return undefined; } const i = s.indexOf(t); return s.slice(0, i).replace(/\u3000/g, '') + e + s.slice(i + t.length).replace(/\u3000/g, ' '); };
  if (L === 'en') {
    const R = document.documentElement; R.lang = 'en'; R.classList.add('en');
    const one = n => { const s = n.data; if (!J.test(s)) return; const p = n.parentElement; if (!p || p.closest('[data-ja]') || /^(STYLE|SCRIPT)$/.test(p.tagName)) return; if (p.tagName === 'SMALL' && p.closest('#ogname,#lname')) { const b = p.parentElement.querySelector('b'); if (b) { const k = b.dataset.k || b.textContent; if (J.test(k)) { p.dataset.ja = 1; n.data = k; } } return; } const e = tr(s); if (e !== undefined) { if (p.tagName === 'B' && p.closest('#ogname,#lname')) p.dataset.k = s.trim(); n.data = e; } };
    const at = e => { for (const k of ['aria-label', 'title']) { const v = e.getAttribute && e.getAttribute(k); if (v && J.test(v)) { const t = tr(v); if (t !== undefined) e.setAttribute(k, t); } } };
    const walk = n => { if (n.nodeType === 3) return one(n); if (n.nodeType !== 1) return; const W = document.createTreeWalker(n, 5), T = [n]; while (W.nextNode()) T.push(W.currentNode); for (const x of T) if (x.nodeType === 1) at(x); /* 読み仮名を先に(名前の元の字を使うため) */ for (const x of T) if (x.nodeType === 3 && x.parentElement && x.parentElement.tagName === 'SMALL') one(x); for (const x of T) if (x.nodeType === 3) one(x); };
    const see = L => { for (const m of L) { if (m.type === 'characterData') one(m.target); else if (m.type === 'attributes') at(m.target); else m.addedNodes.forEach(walk); } }, O = { childList: true, characterData: true, subtree: true };
    const load = document.querySelector('#load'); if (load) { walk(load); new MutationObserver(see).observe(load, O); }
    const all = () => { const h = document.querySelector('#title h1'); if (h) h.dataset.ja = 1; walk(document.body); new MutationObserver(see).observe(document.body, { ...O, attributes: true, attributeFilter: ['aria-label'] }); };
    if (document.body.classList.contains('loading')) { const w = new MutationObserver(() => { if (document.body.classList.contains('loading')) return; w.disconnect(); all(); }); w.observe(document.body, { attributes: true, attributeFilter: ['class'] }); } else all();
    { const t = tr(document.title.split(/[｜|]/)[0]); if (t) document.title = t; }
    const st = document.createElement('style'); st.textContent = `.en{--mi:"Bellefair","Palatino Linotype",Palatino,Georgia,serif;--go:"Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif}
.en #load h1{font-size:clamp(1.7rem,4.6vw,3.2rem);font-weight:400;letter-spacing:.03em;text-align:center}.en #title h1::after{content:"Silver Bell, Crimson Sakura";display:block;font:400 clamp(1.3rem,2.9vw,2.3rem)/1.3 var(--mi);letter-spacing:.05em;color:#f3e6ec}.en #title h1{font-size:clamp(2.7rem,min(7.4vw,11.5vh),6.4rem)}@media (max-height:760px){.en #title{gap:.7rem}}@media (max-height:480px){.en #title h1{font-size:2.3rem}.en #title h1::after{font-size:1.05rem}}.en #title h1 i{font-family:"Shippori Mincho","Yu Mincho",serif}.en [data-ja]{font-family:"Shippori Mincho","Yu Mincho",serif}.en .go,.en #pause h2,.en #fail h2,.en #result h2,.en dialog h2{font-weight:400;letter-spacing:.02em}
@media (max-height:480px){.en body.tc .ar{width:calc(var(--u)*15.4)}.en body.tc #hits,.en body.tc #c40{right:calc(var(--u)*18)}}
.en .nm,.en #bossbar .bn,.en #link{font-family:var(--go)}.en .ar{width:calc(var(--u)*17);font-family:var(--go)}.en .pop{font-family:var(--go);font-size:calc(var(--u)*.98);line-height:1.25;white-space:normal;width:max-content;max-width:calc(var(--u)*13.4)}.en #foeart{font-weight:400;font-size:calc(var(--u)*1.45);letter-spacing:.06em}.en #c40{width:calc(var(--u)*20)}.en #c40 em{font-family:var(--go);font-size:calc(var(--u)*1.2)}.en #ogname b,.en #card h2,.en .bd b{font-weight:400}.en #ogname small{letter-spacing:.12em}.en #lname b{font-weight:400;font-size:calc(var(--u)*5);letter-spacing:.02em}.en #lname small{letter-spacing:.3em}
.en #gcap{letter-spacing:.03em;font-weight:400;font-size:calc(var(--u)*1.7)}.en #hits span{font-family:var(--go)}.en #btns button{font-size:.72rem}.en .warn{max-width:32rem}.en .seg label{white-space:nowrap}.en dialog td,.en dialog th{white-space:normal}`; document.head.append(st);
  }
  const again = k => { const u = new URL(location.href); u.searchParams.delete(k); if (u.href !== location.href) location.replace(u.href); else location.reload(); };
  window.GSETLANG = v => { try { localStorage.setItem(K, v); } catch (e) {} again('lang'); }; window.GSETVOX = v => { try { localStorage.setItem(KV, v); } catch (e) {} again('voice'); };
  { const put = () => { const S = document.querySelector('#set .go'), T = document.querySelector('#title'); if (!S || !T || document.querySelector('#langsel')) return;
      const row = (id, name, now, set) => { const l = document.createElement('label'); l.append(name); const s = document.createElement('select'); s.id = id; for (const [v, t] of [['ja', '日本語'], ['en', 'English']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; o.dataset.ja = 1; s.append(o); } s.value = now; s.addEventListener('input', e => { e.stopPropagation(); set(s.value); }); l.append(s); (document.querySelector('#set .vnote') || S).before(l); };
      row('langsel', L === 'en' ? 'Text language' : '文字の言語 / Text', L, v => window.GSETLANG(v)); row('voxsel', L === 'en' ? 'Voice language' : '声の言語 / Voice', window.GVOX, v => window.GSETVOX(v));
      const b = document.createElement('button'); b.type = 'button'; b.id = 'langb'; b.dataset.ja = 1; b.textContent = L === 'en' ? '日本語' : 'English'; b.lang = L === 'en' ? 'ja' : 'en'; b.addEventListener('click', () => window.GSETLANG(L === 'en' ? 'ja' : 'en')); T.append(b); const st = document.createElement('style'); st.textContent = '#langb{position:absolute;right:max(1.4rem,env(safe-area-inset-right));top:max(1.2rem,env(safe-area-inset-top));padding:.5em 1.1em;background:#0b0d16b8;box-shadow:inset 0 0 0 1px #fff5;border-radius:3px;font:700 .9rem/1.2 system-ui,"Yu Gothic",sans-serif}#langb:hover{background:#f6dfe6;color:#2a0f18}'; document.head.append(st); };
    put(); }
}
