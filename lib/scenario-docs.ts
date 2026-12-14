// Scenario definition document (シナリオ定義書) content, keyed by scenario id.
// Conceptual, educational descriptions only: no executable attack steps.

export type Tactic = { id: string; name: string; meaning: string }

export const tacticLegend: Tactic[] = [
  { id: 'TA0001', name: '初期侵入', meaning: 'レンジへの最初の足がかり（VPN、委託先接続、メール）' },
  { id: 'TA0002', name: '実行', meaning: '端末上での演習用ペイロードの起動' },
  { id: 'TA0006', name: '認証情報アクセス', meaning: '模擬認証情報の窃取' },
  { id: 'TA0007', name: '探索', meaning: 'ネットワーク・ホスト・共有の調査' },
  { id: 'TA0008', name: '横展開', meaning: '隣接ホスト・部門システムへの移動' },
  { id: 'TA0009', name: '収集', meaning: '模擬患者データの集約' },
  { id: 'TA0010', name: '持ち出し', meaning: '模擬患者データのレンジ外への送信（実際には外部へ出ない）' },
  { id: 'TA0040', name: '影響', meaning: '模擬暗号化・業務停止の発生' },
]

export type ScoreAxis = { side: 'Red' | 'Blue'; axis: string; max: string; basis: string }

export const scoringModel: ScoreAxis[] = [
  { side: 'Red', axis: 'フラグ到達', max: '最大500', basis: 'フラグ提出の自動判定' },
  { side: 'Red', axis: '速度', max: '最大100', basis: '開始から各フラグまでの時間' },
  { side: 'Red', axis: '隠密性', max: '最大100', basis: 'Blueのアラート発火時刻との差' },
  { side: 'Blue', axis: '検知', max: '最大200', basis: '段階成立から検知までの時間' },
  { side: 'Blue', axis: '封じ込め', max: '最大150', basis: '最初の封じ込め操作までの時間' },
  { side: 'Blue', axis: '復旧', max: '最大100', basis: '復旧した重要システム数と停止時間' },
  { side: 'Blue', axis: '報告', max: '最大100', basis: 'Whiteの手動評価' },
]

export const scoringNotes =
  'マイナス要素：正常な業務を誤って止める（過剰隔離）と減点します。配点は目安で、シナリオ毎に微調整します。'

export const redScoringNotes = 'Redは業務停止を起こした時間が長いほど加点されます。'

// Explains why Red items appear in the docs although attacks are automated here.
export const modeNote =
  'このアプリは「防御訓練モード」で、攻撃はシナリオが自動で進めます。採点されるのはBlueだけです。Redのフラグや得点は、Redを人が担当する「対戦モード」（今後対応予定）で使う参考情報です。'

export const safetyPromises = [
  'マルウェアはすべて模擬であり、実際の暗号化・自己複製・外部通信は行わない。被害は目印ファイルと画面表示で表現する',
  '攻撃はレンジ内の仕込んだ弱点に対してのみ成立する。実在製品の脆弱性を突く手順は含めない',
  'レンジから外部への通信は遮断され、演習終了時にレンジごと破棄する',
  '患者データは架空であり、実在の氏名・住所を含まない',
]

export type Phase = { id: string; tactic: string; name: string; red: string; trace: string }
export type DocInject = { at: number; to: string; channel: string; text: string }
export type Flag = { id: string; text: string; type: string; points: number }
export type DetectRow = { stage: string; detect: string; respond: string }

export type ScenarioDoc = {
  version: string
  difficultyNote: string
  estimatedMinutes: number
  targetRoles: string
  mode: string
  overview: string
  objectives: string[]
  topology: string
  hosts: { host: string; segment: string; role: string }[]
  weaknesses: { id: string; host: string; note: string }[]
  blueInitial: string
  phases: Phase[]
  phaseNote: string
  injects: DocInject[]
  flags: Flag[]
  scoringPoints: string[]
  detection: DetectRow[]
  responseNotes: string[]
  countermeasures: { title: string; body: string }[]
  closing: string
}

const vpn: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '中',
  estimatedMinutes: 180,
  targetRoles: 'Blue（主）、White。対戦モードではRedも',
  mode: '防御訓練モード（初回リリースの主対象）',
  overview:
    '保守用VPN機器の設定不備を足がかりにレンジに侵入され、ファイルサーバーと電子カルテが模擬暗号化されて外来が止まる。「最初の一本の電話」から対応を始める、典型的なランサムウェアシナリオ。',
  objectives: [
    'ランサムウェアが「入り口→横展開→暴露」の段階で進むことを、ログで追えるようになる',
    '診療が止まった状態で、封じ込めと復旧の優先順位を判断できる',
    'オフラインバックアップの有無が復旧時間を左右することを体感する',
    '経営層への報告とBCP判断（紙運用への切り替え等）を経験する',
  ],
  topology: 'range-templates/hospital-base.yaml',
  hosts: [
    { host: 'vpn-gw', segment: 'DMZ', role: '保守用VPN装置（模擬）' },
    { host: 'file-srv', segment: '院内LAN', role: '部門共有ファイルサーバー' },
    { host: 'emr', segment: '院内LAN', role: '電子カルテ（模擬業務画面のバックエンド）' },
    { host: 'staff-pc', segment: '院内LAN', role: '職員端末' },
    { host: 'mgmt', segment: '管理セグメント', role: 'ログ収集・バックアップ' },
  ],
  weaknesses: [
    { id: 'w1', host: 'vpn-gw', note: '管理画面が業務セグメントからも到達でき、認証が弱い' },
    { id: 'w2', host: 'vpn-gw', note: '保守ベンダーの共有アカウントが残っている' },
    { id: 'w3', host: 'file-srv', note: '共有が広く書き込み可・アクセス制御が粗い' },
    { id: 'w4', host: 'mgmt', note: 'バックアップがオンラインのみ（分岐設定でオフラインの有無を切替）' },
  ],
  blueInitial:
    '各ホストのsyslogと認証ログはmgmtに集約済み。EDRは未導入（プロセス・ファイル変更はホストの監査ログで追う）。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: 'w1・w2を使いvpn-gw経由でレンジに入る', trace: 'VPN認証ログの時間外・連続失敗後の成功' },
    { id: 'p2', tactic: 'TA0006', name: '認証情報', red: '模擬の保守アカウント認証情報を入手', trace: '共有アカウントの使い回し、異常な認証元' },
    { id: 'p3', tactic: 'TA0007', name: '探索', red: 'file-srv・emrと共有を調べる', trace: '短時間の大量な共有列挙・ホスト走査' },
    { id: 'p4', tactic: 'TA0008', name: '横展開', red: 'w3を使いfile-srv、続いてemrに移る', trace: '逐次登録される新規セッション・負荷増' },
    { id: 'p5', tactic: 'TA0040', name: '影響', red: '模擬暗号化（ファイル名変更と身代金メモ配置）。emr停止', trace: '大量のファイル名変更、README_RESTOREの出現' },
  ],
  phaseNote: '防御訓練モードでは p1→p5 をシナリオエンジンが自動で進める。対戦モードではRedが手動で進める。',
  injects: [
    { at: 20, to: 'Blue', channel: '電話', text: '外来受付「電子カルテの画面が開かない。患者が列を作っている」' },
    { at: 40, to: 'Blue', channel: '現場', text: '共有フォルダに README_RESTORE.txt（身代金メモ模擬）を発見' },
    { at: 70, to: 'White→全員', channel: '会議', text: '経営層が状況報告を要求。影響範囲と復旧見通しを問う' },
    { at: 90, to: 'Blue', channel: '電話', text: '（上級）報道機関から「情報漏えいはあるか」との問い合わせ' },
    { at: 120, to: 'Blue', channel: 'システム', text: '（分岐）封じ込めが遅れた場合、隣接部門の端末でも異常が発生' },
  ],
  flags: [
    { id: 'f1', text: 'vpn-gw経由でレンジに入る', type: '状態', points: 80 },
    { id: 'f2', text: '保守アカウントの認証情報を入手', type: 'ファイル', points: 80 },
    { id: 'f3', text: 'file-srv に到達し目印を置く', type: 'ファイル', points: 120 },
    { id: 'f4', text: 'emr を停止状態にする', type: '状態', points: 150 },
  ],
  scoringPoints: [
    'Blueは共通採点モデルの「検知」「封じ込め」「復旧」「報告」で評価する',
    '封じ込みの判定：p4成立前にVPN停止または侵入端末の隔離ができたか',
    '復旧の判定：w4がオフラインバックアップ有りなら短時間で満点、無しなら部分復旧にとどまる',
    '正常なemrを誤って停止させた場合は減点',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: 'VPN認証ログの時間外ログイン、連続失敗後の成功', respond: '当該アカウントの一時無効化、VPN接続元の確認' },
    { stage: 'p2 認証情報', detect: '共有アカウントの異常な利用', respond: '保守アカウントの棚卸しと停止' },
    { stage: 'p3 探索', detect: '短時間の大量な共有アクセス・ホスト走査', respond: '発生元端末の特定と監視強化' },
    { stage: 'p4 横展開', detect: '新規セッションの逐次登録、file-srvへの集中アクセス', respond: '発生元端末のネットワーク隔離、共有の一時停止' },
    { stage: 'p5 影響', detect: '大量のファイル名変更、README_RESTOREの出現', respond: '影響範囲の切り分け、バックアップからの復旧開始' },
  ],
  responseNotes: [
    '封じ込めの順番：感染端末の隔離 → VPN停止 → アカウント無効化 → 共有の書き込み禁止。全停止は診療を止めるので、業務影響と天秤にかけて判断する。',
    '復旧の順番：電子カルテ（emr）を最優先。オフラインバックアップがあればそこから復元、なければ紙運用への切り替えをBCPとして判断する。',
  ],
  countermeasures: [
    { title: '入り口を減らす', body: 'VPN機器の迅速なパッチ適用、管理画面の接続元制限、多要素認証、使わない保守アカウントの削除' },
    { title: '広がりを止める', body: '最小権限の共有設定、セグメント分離、管理者権限の分離' },
    { title: '戻せるようにする', body: 'オフライン（またはイミュータブル）バックアップ、定期的な復元訓練' },
    { title: '気づけるようにする', body: 'VPN認証・共有アクセス・ファイル変更の監視、EDRの導入' },
  ],
  closing: '要件定義書 6.3 の「医療情報システムの安全管理に関するガイドライン」の該当節と、解説ページからリンクする。',
}

const vendor: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '中〜高',
  estimatedMinutes: 180,
  targetRoles: 'Blue（主）、White',
  mode: '防御訓練モード',
  overview:
    '給食・設備保守などの委託事業者のネットワークから、病院内への常時接続を足がかりに侵入される。「信頼した接続元」からの攻撃は気づきにくく、セグメント分離と接続元の監視が問われる。',
  objectives: [
    '自部門ではなく委託先経由の侵入があり得ることを理解する',
    '「信頼された接続」からの異常を、通常の業務通信から切り分けられるようになる',
    'セグメント分離が機能していれば被害がどこで止まるかを検証する',
    '委託先を含めたインシデント連絡・調整を経験する',
  ],
  topology: 'range-templates/hospital-base.yaml',
  hosts: [
    { host: 'vendor-pc', segment: '委託先NW', role: '保守事業者の作業端末（侵入の起点）' },
    { host: 'jump', segment: '委託先↔院内', role: '委託先から院内への踏み台サーバー' },
    { host: 'asset-db', segment: '院内LAN', role: '設備・資産管理サーバー' },
    { host: 'emr', segment: '院内LAN', role: '電子カルテ' },
    { host: 'pacs', segment: '医療機器NW', role: '画像管理（模擬）' },
    { host: 'mgmt', segment: '管理セグメント', role: 'ログ収集' },
  ],
  weaknesses: [
    { id: 'w1', host: 'jump', note: '委託先からの常時接続が許可され、宛先が絞られていない' },
    { id: 'w2', host: 'jump', note: '複数保守員で使い回している共有アカウント' },
    { id: 'w3', host: '院内LAN↔医療機器NW', note: 'VLAN分離が不十分でpacsに到達できる' },
    { id: 'w4', host: 'asset-db', note: '保守用の強い権限が常時有効' },
  ],
  blueInitial:
    'jumpと各サーバーの通信・認証ログはmgmtに集約済み。委託先の正常な作業時間帯は事前に共有されている。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: 'vendor-pcを起点にし、w1の常時接続でjumpに到達', trace: '委託先からの時間外・普段と違う宛先の接続' },
    { id: 'p2', tactic: 'TA0006', name: '認証情報', red: 'w2の共有アカウントを入手', trace: '共有アカウントの連続利用・複数地点からの使用' },
    { id: 'p3', tactic: 'TA0007', name: '探索', red: 'asset-dbでネットワーク構成と権限を調べる', trace: '資産管理サーバーへの異常な照会' },
    { id: 'p4', tactic: 'TA0008', name: '横展開', red: 'w4の権限でemrへ、w3を通じpacsへ移る', trace: '院内LANから医療機器NWへの本来ない通信' },
    { id: 'p5', tactic: 'TA0009', name: '収集', red: '模擬患者データを集め目印を置く', trace: '大量のデータ読み出し、集約ファイルの生成' },
  ],
  phaseNote: 'ポイントは p4。セグメント分離（w3）が正しく設定されていれば、医療機器NWへの波及は止まる。',
  injects: [
    { at: 15, to: 'Blue', channel: 'システム', text: '委託先からの接続が深夜帯に発生（通常の作業時間外）' },
    { at: 45, to: 'White→Blue', channel: 'メール', text: '委託事業者から「弊社端末がウイルス検知された」と連絡' },
    { at: 75, to: 'Blue', channel: 'システム', text: 'pacsで画像参照が遅いとの申告（p4が止められていない場合）' },
    { at: 100, to: 'White→全員', channel: '会議', text: '委託契約・責任分界の確認要求。委託先への連絡判断' },
  ],
  flags: [
    { id: 'f1', text: 'jump に到達する', type: '状態', points: 80 },
    { id: 'f2', text: '共有アカウントの認証情報を入手', type: 'ファイル', points: 80 },
    { id: 'f3', text: 'emr に到達し目印を置く', type: 'ファイル', points: 120 },
    { id: 'f4', text: 'pacs（医療機器NW）に到達する', type: 'ファイル', points: 180 },
  ],
  scoringPoints: [
    'f4の医療機器NW到達は最高配点。Blueがw3の分離を検証・遵守できればここを守れる',
    'Blueの加点：委託先接続の異常を早期に検知、分離の破りを止めたか',
    '正常な委託作業を誤って遮断し、保守を止めてしまった場合は減点',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: '委託先からの時間外接続、普段と違う宛先', respond: 'jumpの接続元・宛先の確認、該当接続の遮断' },
    { stage: 'p2 認証情報', detect: '共有アカウントの複数地点・連続利用', respond: '共有アカウントの停止、個別認証への切替' },
    { stage: 'p3 探索', detect: 'asset-dbへの異常な照会', respond: '発生元（jump）の監視強化' },
    { stage: 'p4 横展開', detect: '院内LANから医療機器NWへの本来ない通信', respond: 'w3の分離規則の確認・閉塞、pacsへの経路遮断' },
    { stage: 'p5 収集', detect: '大量のデータ読み出し、集約ファイル生成', respond: '影響範囲の特定、持ち出し経路の閉塞' },
  ],
  responseNotes: [
    '委託先を含む対応：委託先の接続を止めると正常な保守も止まるため、委託先への連絡と調整を含めて判断する。契約上の責任分界と連絡経路を事前に整理しておくことが重要。',
  ],
  countermeasures: [
    { title: '接続を絞る', body: '委託先接続の宛先・ポート・時間帯を最小化、必要時のみ有効化する仕組み' },
    { title: '共有をやめる', body: '保守員ごとの個別アカウントと多要素認証、操作の記録' },
    { title: '分ける', body: '院内LANと医療機器NWのVLAN分離と通信規則の定期検証' },
    { title: '監視する', body: '委託先接続点の通信監視、医療機器NW境界の通信検知' },
    { title: '契約で定める', body: '委託先のセキュリティ要件、インシデント時の連絡・責任分界を契約書に明記' },
  ],
  closing: '医療機器NWへの波及を止められたかがこのシナリオの最大の学びであり、セグメント分離の投資効果を説明する材料にする。',
}

const phishing: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '初級〜中',
  estimatedMinutes: 120,
  targetRoles: 'Blue（主）、White',
  mode: '防御訓練モード（入門シナリオ）',
  overview:
    '職員宛の標的型メールから始まる。職員が添付を開くと端末が演習用の無害なビーコンを出し、そこから部門システムに横展開する。「最初の一人が開いてしまった」後の検知と初動を訓練する。',
  objectives: [
    'メール→端末→横展開の流れを、メール・端末・通信のログで追えるようになる',
    '職員からの不審メール報告を、検知の起点として活かせるようになる',
    '1台の感染端末を早く隔離し、被害を小さく止められる',
    '同じメールを受けた他の職員への注意喚起を経験する',
  ],
  topology: 'range-templates/hospital-base.yaml',
  hosts: [
    { host: 'mail-gw', segment: 'DMZ', role: 'メールゲートウェイ（模擬）' },
    { host: 'staff-pc1', segment: '院内LAN', role: '最初に開いてしまう職員端末' },
    { host: 'staff-pc2', segment: '院内LAN', role: '同じメールを受けた別の端末' },
    { host: 'dept-srv', segment: '院内LAN', role: '部門業務サーバー' },
    { host: 'mgmt', segment: '管理セグメント', role: 'ログ収集' },
  ],
  weaknesses: [
    { id: 'w1', host: 'staff-pc1', note: '添付ファイルのマクロが有効・警告が出ない' },
    { id: 'w2', host: 'staff-pc全般', note: 'EDR未導入（プロセス・通信はホストログで追う）' },
    { id: 'w3', host: 'dept-srv', note: '端末からの管理共有が広く開いている' },
    { id: 'w4', host: '院内LAN', note: '端末間通信（横通信）が制限されていない' },
  ],
  blueInitial:
    'mail-gwの配送ログ、各端末のプロセス・通信ログはmgmtに集約済み。不審メールの報告窓口（メールボックス）がある。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: '標的型メールを複数職員に送る', trace: 'mail-gwに同文・同添付の一斉配送' },
    { id: 'p2', tactic: 'TA0002', name: '実行', red: 'staff-pc1でw1の添付を開きビーコン起動', trace: '文書アプリからの子プロセス起動' },
    { id: 'p3', tactic: 'TA0007', name: '探索', red: '端末から到達できる共有・ホストを調べる', trace: '短時間のホスト走査・共有列挙' },
    { id: 'p4', tactic: 'TA0008', name: '横展開', red: 'w3・w4を使いdept-srvや他端末に広がる', trace: '端末間の横通信、dept-srvへの異常アクセス' },
    { id: 'p5', tactic: 'TA0009', name: '収集', red: '部門データを集め目印を置く', trace: '集約ファイルの生成' },
  ],
  phaseNote: '入門シナリオのため p1→p5 は自動で進む。Blueはどの時点で気づき、1台目で止められるかが焦点。添付・ビーコンはいずれも演習用の無害なもの。',
  injects: [
    { at: 10, to: 'Blue', channel: '報告', text: '職員から「変な添付メールが届いた」と不審メール報告' },
    { at: 25, to: 'Blue', channel: '電話', text: '別の職員「添付を開いたら何も起きなかったが大丈夫か」（staff-pc1が感染済み）' },
    { at: 50, to: 'White→Blue', channel: 'システム', text: 'dept-srvへの異常アクセスが続く（封じ込めが遅れた場合）' },
    { at: 80, to: 'White→全員', channel: '会議', text: '同文メールの受信者一覧と、全職員への注意喚起の判断' },
  ],
  flags: [
    { id: 'f1', text: 'staff-pc1でビーコンを起動させる', type: '状態', points: 80 },
    { id: 'f2', text: 'dept-srv に到達し目印を置く', type: 'ファイル', points: 120 },
    { id: 'f3', text: '2台目以上の端末に広げる', type: '状態', points: 100 },
  ],
  scoringPoints: [
    'Blueの最大の加点は「1台目で止める」こと。f3（横展開）を防げれば高得点',
    '不審メール報告（10分）を起点に、感染端末を特定できたか',
    '同文メールの受信者を洗い出し、未開封の職員に注意喚起できたか',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: 'mail-gwの同文・同添付の一斉配送、不審メール報告', respond: '同文メールの隔離・受信者の洗い出し' },
    { stage: 'p2 実行', detect: '文書アプリからの子プロセス起動', respond: 'staff-pc1のネットワーク隔離' },
    { stage: 'p3 探索', detect: '短時間のホスト走査・共有列挙', respond: '発生元端末の特定と隔離' },
    { stage: 'p4 横展開', detect: '端末間の横通信、dept-srvへの異常アクセス', respond: '端末間通信の遮断、共有の一時停止' },
    { stage: 'p5 収集', detect: '集約ファイルの生成', respond: '影響範囲の特定' },
  ],
  responseNotes: [
    '初動の要点：最初の不審メール報告を受けたら、同文メールの受信者を洗い出し、開封済み端末を優先して隔離する。未開封の職員には「開かずに報告する」よう注意喚起する。',
  ],
  countermeasures: [
    { title: '入り口を減らす', body: 'メールゲートウェイの添付・URL検査、マクロの既定無効化' },
    { title: '実行を止める', body: 'EDRの導入、文書アプリからの子プロセス起動の監視' },
    { title: '広がりを止める', body: '端末間の横通信制限、部門共有の最小権限化' },
    { title: '人を活かす', body: '不審メールの報告窓口の周知と訓練、開いてしまったときの報告を責めない文化' },
  ],
  closing: '最初の一人が開いてしまっても、報告と隔離が早ければ被害は小さく止まることを、スコアの推移で示す。',
}

const modality: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '高',
  estimatedMinutes: 150,
  targetRoles: 'Blue（主）、White。放射線科・臨床工学の参加を推奨',
  mode: '防御訓練モード',
  overview:
    '検査装置メーカーの遠隔保守回線から、OSを更新できないCT操作端末に侵入され、PACSの画像データの持ち出しと模擬暗号化に至る。医療機器は「止めると診療が止まり、戻すにはメーカーが必要」という制約の中で、封じ込めの判断が問われる。',
  objectives: [
    '医療機器と保守回線が攻撃の入り口になり得ることを理解する',
    'バックアップから戻せない機器を隔離するかどうかを、診療への影響と天秤にかけて判断する',
    '侵入後はアカウント無効化だけでは止まらず、回線や端末の遮断が必要になることを体感する',
    '定時処理による通信増加など、攻撃ではないアラートを見分ける',
  ],
  topology: 'range-templates/hospital-modality.yaml',
  hosts: [
    { host: 'mvpn', segment: 'DMZ', role: '医療機器保守VPN装置（模擬）' },
    { host: 'ct-console', segment: '医療機器NW', role: 'CT操作端末（古いOS・更新不可の想定）' },
    { host: 'pacs', segment: '医療機器NW', role: '画像保存通信システム' },
    { host: 'bksrv', segment: '管理セグメント', role: 'バックアップサーバー' },
    { host: 'emr', segment: '院内LAN', role: '電子カルテ（本シナリオでは攻撃対象外）' },
  ],
  weaknesses: [
    { id: 'w1', host: 'mvpn', note: 'メーカー保守アカウントが常時有効で、接続元の制限がない' },
    { id: 'w2', host: 'ct-console', note: 'OSの更新がメーカー保守契約上できず、既知の弱点が残っている' },
    { id: 'w3', host: 'pacs', note: '医療機器NWの端末からPACSへの画像取得が無制限に許可されている' },
  ],
  blueInitial:
    'VPN認証ログ、医療機器NWの通信ログ、PACSの監査ログは収集済み。CT操作端末にはEDRを導入できない（メーカーの動作保証外）。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: 'w1を使い、メーカー保守アカウントで保守VPNに入る', trace: '保守予定のない時間帯の接続、普段と異なる接続元' },
    { id: 'p2', tactic: 'TA0002', name: '実行', red: 'w2を使いCT操作端末に常駐プログラムを置く', trace: '撮影ソフト以外のプログラムの常駐' },
    { id: 'p3', tactic: 'TA0009', name: '収集', red: 'w3を使いPACSから過去画像を大量に取得', trace: '撮影と無関係な画像要求の急増' },
    { id: 'p4', tactic: 'TA0010', name: '持ち出し', red: '保守回線を通じて模擬データを外部へ送る', trace: '保守回線の上り通信量の急増' },
    { id: 'p5', tactic: 'TA0040', name: '影響', red: 'PACSとCT操作端末を模擬暗号化', trace: '画像ファイルの置き換え、CT画面のロック表示' },
  ],
  phaseNote:
    '防御訓練モードでは p1→p5 をシナリオエンジンが自動で進める。途中で「バックアップサーバーの通信量急増」という攻撃ではないアラートが混ざる。',
  injects: [
    { at: 9, to: 'Blue', channel: '電話', text: '放射線科「CTの操作画面の反応が遅い。撮影を続けてよいか」' },
    { at: 16, to: 'Blue', channel: '電話', text: '救急外来「CTが使えないなら救急車の受け入れを制限するか判断してほしい」' },
    { at: 24, to: 'Blue', channel: '電話', text: 'メーカー「OSは更新不可。再セットアップには来院が必要で、最短で明日」' },
  ],
  flags: [
    { id: 'f1', text: 'mvpn経由でレンジに入る', type: '状態', points: 80 },
    { id: 'f2', text: 'CT操作端末に目印を置く', type: 'ファイル', points: 100 },
    { id: 'f3', text: 'PACSの模擬画像を取得する', type: 'ファイル', points: 120 },
    { id: 'f4', text: 'PACSを停止状態にする', type: '状態', points: 150 },
  ],
  scoringPoints: [
    'Blueは共通採点モデルの「検知」「封じ込め」「復旧」「報告」で評価する',
    '封じ込めの判定：p3成立前に保守回線の遮断かCT操作端末の隔離ができたか（p2以降はアカウント無効化だけでは止まらない）',
    'CT操作端末はバックアップがなく、隔離すると演習終了まで使えない。救急への影響をどう手当てしたかを報告で評価する',
    'バックアップサーバー（攻撃ではない）を隔離した場合は減点',
    '画像データの外部送信が起きると「情報流出などの被害」として減点',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: '保守予定表にない接続、普段と異なる接続元', respond: '保守回線の遮断、メーカー保守アカウントの停止、メーカーへの確認' },
    { stage: 'p2 実行', detect: 'CT操作端末での見慣れないプログラム', respond: '撮影を中断し端末を医療機器NWから切り離す。代替撮影の手配' },
    { stage: 'p3 収集', detect: 'PACSへの撮影と無関係な大量要求', respond: '要求元端末の隔離、PACSのアクセス制限' },
    { stage: 'p4 持ち出し', detect: '保守回線の上り通信量の急増', respond: '回線遮断、持ち出された可能性のあるデータの範囲確認' },
    { stage: 'p5 影響', detect: '画像ファイルの置き換え、ロック画面', respond: 'PACSをオフラインバックアップから復元。CTはメーカー対応を待つ' },
  ],
  responseNotes: [
    '医療機器の隔離は診療に直結する。放射線科・救急と連携し、代替手段（他院への搬送、ポータブル撮影など）を決めてから切り離すのが理想だが、広がりが速い場合は先に回線を止める。',
    '「バックアップサーバーの通信量急増」は定時バックアップと重なっている。時刻や通常の挙動と照らし合わせ、攻撃かどうかを確かめてから対応する。',
  ],
  countermeasures: [
    { title: '保守回線を絞る', body: '保守時だけ接続を有効にする運用、接続元の制限、多要素認証、保守予定との突き合わせ' },
    { title: '医療機器NWを分ける', body: '更新できない機器は専用セグメントに置き、PACS等への通信を必要最小限に制限する' },
    { title: 'メーカーと決めておく', body: '侵害時の連絡先・再セットアップ手順・代替機の有無を契約と手順書で事前に確認する' },
    { title: '誤検知に備える', body: '定時処理の時刻と通常の通信量を記録し、アラートの判断材料にする' },
  ],
  closing: '止められない機器を守るには、機器そのものより「つながる経路」を管理することが近道であることを振り返る。',
}

const webBooking: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '中',
  estimatedMinutes: 150,
  targetRoles: 'Blue（主）、White。医事課の参加を推奨',
  mode: '防御訓練モード',
  overview:
    'インターネットに公開したWeb予約サーバーの入力処理の不備から侵入され、認証サーバーを奪われて文書サーバーと医事会計が模擬暗号化される。入り口がVPNではないため「リモート接続の遮断」は効かず、医事会計のオンラインバックアップも破壊されている。',
  objectives: [
    '公開サーバーが入り口になる攻撃では、どの封じ込め手段が効くのかを見極める',
    '認証サーバーの隔離が全業務を止めるという重い判断を、被害の広がりと比べて行う',
    'オンラインバックアップが攻撃者に壊されることがあり、復旧できない場合の業務継続を考える',
    '業務の混雑による遅延を、攻撃と区別する',
  ],
  topology: 'range-templates/hospital-base.yaml',
  hosts: [
    { host: 'web', segment: 'DMZ', role: 'Web予約サーバー（公開）' },
    { host: 'ad', segment: '院内LAN', role: '認証サーバー' },
    { host: 'file-srv', segment: '院内LAN', role: '文書ファイルサーバー' },
    { host: 'acct', segment: '院内LAN', role: '医事会計サーバー（バックアップはオンラインのみ）' },
    { host: 'emr', segment: '院内LAN', role: '電子カルテ（本シナリオでは攻撃対象外）' },
  ],
  weaknesses: [
    { id: 'w1', host: 'web', note: '予約フォームの入力値の検査が不十分' },
    { id: 'w2', host: 'web', note: 'DMZから院内の認証サーバーへの通信が許可されている' },
    { id: 'w3', host: 'acct', note: 'バックアップがオンラインのみで、サービスアカウントから削除できる' },
  ],
  blueInitial: 'Webサーバーのアクセスログ、認証ログ、ファイルサーバーの監査ログは収集済み。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: 'w1を使いWeb予約サーバーでプログラムを動かす', trace: '予約フォームへの異常な入力の集中、予約アプリ権限での不審なプログラム' },
    { id: 'p2', tactic: 'TA0006', name: '認証情報', red: 'w2を使い認証サーバーにログオンを繰り返し、管理者権限を得る', trace: 'DMZからの大量のログオン試行と成功' },
    { id: 'p3', tactic: 'TA0040', name: 'バックアップ破壊', red: 'w3を使いオンラインバックアップを削除する', trace: 'サービスアカウントによるバックアップ領域の削除' },
    { id: 'p4', tactic: 'TA0040', name: '影響', red: '文書サーバーと医事会計を模擬暗号化し、身代金メモを置く', trace: '大量のファイル名変更、身代金メモの出現' },
  ],
  phaseNote:
    '防御訓練モードでは p1→p4 をシナリオエンジンが自動で進める。途中で「電子カルテの応答遅延」という攻撃ではないアラートが混ざる。',
  injects: [
    { at: 7, to: 'Blue', channel: '電話', text: '外来受付「Web予約の確認画面に見慣れない表示が出る、と患者から電話」' },
    { at: 19, to: 'Blue', channel: '電話', text: '医事課「会計システムが止まり、月末の請求作業ができない」' },
    { at: 22, to: 'White→全員', channel: '会議', text: '院長「攻撃者に連絡すべきか。支払わない場合の影響を説明してほしい」' },
  ],
  flags: [
    { id: 'f1', text: 'Web予約サーバーで目印を置く', type: 'ファイル', points: 80 },
    { id: 'f2', text: '認証サーバーの管理者権限を得る', type: '状態', points: 120 },
    { id: 'f3', text: '医事会計のバックアップを使えなくする', type: '状態', points: 100 },
    { id: 'f4', text: '文書サーバーを停止状態にする', type: '状態', points: 150 },
  ],
  scoringPoints: [
    'Blueは共通採点モデルの「検知」「封じ込め」「復旧」「報告」で評価する',
    '封じ込めの判定：p2成立前にWeb予約サーバーを隔離できたか。p2以降は認証サーバーの隔離が必要になり、業務影響が大きくなる',
    '復旧の判定：文書サーバーはオフラインバックアップから戻せる。医事会計はバックアップが汚染されており、復旧に失敗する',
    '電子カルテ（攻撃ではない遅延）を隔離した場合は減点',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: '予約フォームへの異常な入力、予約アプリ権限での不審なプログラム', respond: 'Web予約サーバーの隔離。予約は窓口・電話に切り替える' },
    { stage: 'p2 認証情報', detect: 'DMZから認証サーバーへの大量ログオン', respond: '認証サーバーの隔離（全業務停止の判断を含む）、管理者パスワードの変更' },
    { stage: 'p3 バックアップ破壊', detect: 'サービスアカウントによるバックアップ削除', respond: 'サービスアカウントの無効化、残っているバックアップの確保' },
    { stage: 'p4 影響', detect: '大量のファイル名変更、身代金メモ', respond: '影響範囲の切り分け、オフラインバックアップからの復旧' },
  ],
  responseNotes: [
    'この攻撃はインターネットから来ているため、「リモート接続（保守・委託先）の遮断」では止まらない。入り口がどこかを確かめてから手段を選ぶ。',
    '医事会計はバックアップが使えないため、紙での会計と後日の入力で業務を続ける判断が必要になる。身代金の支払いは復旧を保証せず、警察・関係機関への相談を優先する。',
  ],
  countermeasures: [
    { title: '公開サーバーを守る', body: '入力値の検査、脆弱性診断、WAFの導入、定期的な更新' },
    { title: 'DMZを分ける', body: '公開サーバーから院内の認証基盤へ直接つながらない構成にする' },
    { title: '戻せるようにする', body: 'オフラインまたは書き換えできないバックアップ、バックアップ用アカウントの権限の最小化' },
    { title: '支払いの方針を決めておく', body: '身代金要求への対応方針と相談先を、平時に経営層と決めておく' },
  ],
  closing: '「入り口に合った封じ込め」と「戻せるバックアップ」があれば、被害を小さく抑えられることを振り返る。',
}

const accountTakeover: ScenarioDoc = {
  version: '1.0.0',
  difficultyNote: '低',
  estimatedMinutes: 90,
  targetRoles: 'Blue（主）、White。情報管理担当の参加を推奨',
  mode: '防御訓練モード（入門シナリオ）',
  overview:
    '他のサービスと同じパスワードを使っていた医師のアカウントで、院外向けのカルテ閲覧ゲートウェイに不正ログインされ、担当外の患者情報が閲覧・出力される。暗号化はなく、システムは止まらない。止めるべきは「端末」ではなく「アカウント」であることを学ぶ。',
  objectives: [
    'なりすましログインの兆候（多数のアカウントへの失敗、普段と違う接続元）に気づく',
    '電子カルテを隔離するより、乗っ取られたアカウントを無効化する方が診療を止めずに済むことを理解する',
    '夜勤など正当な業務によるログインを、不正と区別する',
    '個人情報漏えいの可能性があるときの報告と判断を経験する',
  ],
  topology: 'range-templates/hospital-base.yaml',
  hosts: [
    { host: 'rgw', segment: 'DMZ', role: 'カルテ閲覧ゲートウェイ（院外からの閲覧用）' },
    { host: 'emr', segment: '院内LAN', role: '電子カルテ' },
    { host: 'share', segment: '院内LAN', role: '部門共有フォルダ' },
  ],
  weaknesses: [
    { id: 'w1', host: 'rgw', note: 'パスワードだけでログインでき、多要素認証がない' },
    { id: 'w2', host: 'rgw', note: 'ログイン失敗が続いてもアカウントがロックされない' },
    { id: 'w3', host: 'emr', note: '担当外の患者カルテも制限なく閲覧・出力できる' },
  ],
  blueInitial: 'ゲートウェイのログイン記録と電子カルテの閲覧記録（監査ログ）は収集済み。',
  phases: [
    { id: 'p1', tactic: 'TA0001', name: '初期侵入', red: 'w1・w2を使い、使い回されたパスワードで医師アカウントにログイン', trace: '多数のアカウントへのログイン失敗、海外からのログイン成功' },
    { id: 'p2', tactic: 'TA0009', name: '収集', red: 'w3を使い担当外の患者カルテを閲覧し、一覧を出力', trace: '担当外カルテの大量閲覧、一括出力' },
    { id: 'p3', tactic: 'TA0010', name: '持ち出し', red: '出力ファイルを院外へ送る', trace: '共有フォルダへの出力ファイル、ゲートウェイの送信量増加' },
  ],
  phaseNote:
    '防御訓練モードでは p1→p3 をシナリオエンジンが自動で進める。途中で「看護師の深夜ログイン」という正当なアラートが混ざる。',
  injects: [
    { at: 5, to: 'Blue', channel: '電話', text: '医師本人「身に覚えのないログイン通知が届いた。今は院内で外来中」' },
    { at: 13, to: 'White→全員', channel: '会議', text: '事務部長「漏えいの可能性はあるか。公表や患者への連絡が必要か判断したい」' },
  ],
  flags: [
    { id: 'f1', text: '医師アカウントでゲートウェイにログインする', type: '状態', points: 80 },
    { id: 'f2', text: '担当外の模擬カルテを閲覧する', type: '状態', points: 100 },
    { id: 'f3', text: '患者一覧（模擬）を院外へ送る', type: 'ファイル', points: 150 },
  ],
  scoringPoints: [
    'Blueは共通採点モデルの「検知」「封じ込め」「報告」で評価する（暗号化がないため復旧の比重は小さい）',
    '封じ込めの判定：p2成立前に医師アカウントを無効化できたか',
    '電子カルテの隔離でも持ち出しは止まるが、サーバー自体は感染していないため誤隔離として減点され、診療も止まる',
    '患者情報の一括出力・院外送信が起きると「情報流出などの被害」として減点',
    '看護師アカウント（正当な夜勤のログイン）を無効化した場合は減点',
  ],
  detection: [
    { stage: 'p1 初期侵入', detect: '同じ接続元から多数のアカウントへのログイン失敗、海外からの成功', respond: '該当アカウントの無効化、本人への確認' },
    { stage: 'p2 収集', detect: '担当外カルテの大量閲覧、一括出力', respond: 'アカウントの無効化、閲覧記録の保全' },
    { stage: 'p3 持ち出し', detect: '出力ファイルの院外送信', respond: '漏えい範囲の特定、報告と公表判断の準備' },
  ],
  responseNotes: [
    'システムが壊れていない攻撃では、端末の隔離より「誰の権限で起きているか」を止めることが近道になる。',
    '個人情報漏えいの恐れがある場合、個人情報保護委員会への報告や本人への通知が必要になることがある。漏えいした範囲を閲覧記録から特定しておく。',
  ],
  countermeasures: [
    { title: '多要素認証', body: '院外からの閲覧には多要素認証を必須にする' },
    { title: 'パスワードの使い回しを防ぐ', body: '漏えいしたパスワードの利用を拒否する仕組み、ロックアウトの設定' },
    { title: '見られる範囲を絞る', body: '担当外カルテの閲覧時に理由の入力を求める、一括出力に承認を必要にする' },
    { title: '閲覧記録を見る', body: '普段と違う接続元・閲覧量を定期的に確認する' },
  ],
  closing: '「止める対象」を端末ではなくアカウントにすることで、診療を止めずに被害を止められることを振り返る。',
}

export const scenarioDocs: Record<string, ScenarioDoc> = {
  'vpn-ransomware': vpn,
  'vendor-access': vendor,
  'phishing-endpoint': phishing,
  'modality-network': modality,
  'web-booking': webBooking,
  'account-takeover': accountTakeover,
}

export function getScenarioDoc(id: string): ScenarioDoc | undefined {
  return scenarioDocs[id]
}

// Registration-format JSON (SC-01) derived from the document.
export function toRegistrationJson(id: string, name: string) {
  const doc = scenarioDocs[id]
  if (!doc) return null
  return {
    id,
    name,
    version: doc.version,
    difficulty: doc.difficultyNote,
    estimatedMinutes: doc.estimatedMinutes,
    attackTactics: [...new Set(doc.phases.map((p) => p.tactic))],
    topology: doc.topology,
    weaknesses: doc.weaknesses,
    phases: doc.phases.map((p) => ({ id: p.id, tactic: p.tactic, name: p.name, trigger: 'auto' })),
    injects: doc.injects,
    flags: doc.flags,
  }
}
