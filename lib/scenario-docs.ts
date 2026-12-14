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

export const scenarioDocs: Record<string, ScenarioDoc> = {
  'vpn-ransomware': vpn,
  'vendor-access': vendor,
  'phishing-endpoint': phishing,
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
