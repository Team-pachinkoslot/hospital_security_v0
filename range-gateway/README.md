# 演習用サーバー（調査用ターミナルの中継）

Blue画面の「調査用ターミナル」で入力したコマンドを、演習ごとに作る隔離コンテナの中で実行するサーバーです。Vercelのアプリとは別に、Dockerが動く仮想サーバー（VPS）に置きます。

```
ブラウザ ─(HTTPS・招待コード→入場券)→ Caddy または Cloudflare Tunnel → 中継サーバー → docker-proxy → Docker
                                                              └→ 演習ごとのコンテナ（ネットワークなし）
```

## 守りの仕組み

| 対策 | 内容 |
|---|---|
| 入口は1つ | 外部に公開するのはCaddyの443番（と証明書取得用の80番）だけ。Dockerの操作口は公開しない |
| 招待コード | 講師が発行したコードを入力した人だけが使える。コードごとに使える演習の数と有効期限を決められ、いつでも無効化できる（無効化すると使用中の人も止まる）。総当たりは回数制限で防ぐ。コードそのものは保存せず、ハッシュ値だけを保存 |
| 入場券 | コードが通ると、その演習専用の入場券（最長4時間）を中継サーバーが発行。他サイトのページからの要求も拒否（Origin確認） |
| シェルを渡さない | 許可リストのコマンド（ls, cat, grep, tail など）だけを、シェルを通さずに実行。`;` `&&` `>` `$( )` は受け付けない |
| 外に出られない | コンテナは `--network none`。外部への通信も、他のコンテナへの通信もできない |
| 権限を最小に | root以外のユーザー、特権なし（`--cap-drop ALL`）、読み取り専用、メモリ128MB・CPU 0.25・プロセス64まで |
| Dockerの操作を限定 | 中継サーバーはdocker.sockを直接持たず、必要なAPIだけを通す docker-proxy 経由で操作 |
| 自動で消える | 作成から90分、または操作がないまま20分で削除 |
| 数の上限 | 同時に動くコンテナは20個まで。1つの接続元あたり、コマンドは毎分40回、作成は10分に5回まで |
| 緊急停止 | `.env` の `CREATION_DISABLED=1` で新規作成を止められる |
| 記録 | 実行されたコマンドは、接続元・演習IDと一緒に `docker compose logs gateway` に残る |

## 手元のPCで試す（Docker Desktop）

HTTPSなしで、中継サーバーを `127.0.0.1:8080` だけで動かします（同じPCからしか接続できません）。

```bash
cd range-gateway
cp .env.example .env
# .env を編集: RANGE_DOMAIN=localhost / ALLOWED_ORIGINS=http://localhost:3000 /
#              RANGE_SESSION_SECRET=<openssl rand -hex 32 の出力>
docker build -t hospital-range-shell:1 range-image/
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

アプリ側は、リポジトリ直下の `.env.local` に次を書いて `pnpm dev` で起動します。

```
RANGE_GATEWAY_URL=http://localhost:8080
```

招待コードを作って、Blue画面のターミナルに入力します（下の「招待コード」を参照）。

止めるとき：`docker compose -f docker-compose.yml -f docker-compose.local.yml down` と `docker rm -f $(docker ps -aq --filter label=hospital-range=1)`

Docker Desktop では gVisor（`runsc`）は使えないため、`RANGE_RUNTIME` は空のままにします。

## 無料で公開する：Cloudflare Tunnel（VPS・ドメイン不要）

手元や学校のPCのDockerで動かしたまま、インターネットから使えるようにします。ルーターのポート開放もドメインも要りません。

```bash
cd range-gateway
# .env の ALLOWED_ORIGINS を VercelのアプリのURL（https://…vercel.app）にする
docker build -t hospital-range-shell:1 range-image/
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml logs tunnel | grep -o 'https://[a-z0-9-]*\.trycloudflare.com'
```

表示された `https://….trycloudflare.com` を、Vercelの環境変数 `RANGE_GATEWAY_URL` に設定して再デプロイします。

注意：
- **URLはトンネルを再起動するたびに変わります**。そのたびにVercelの設定と再デプロイが必要です。固定したい場合は、Cloudflareに登録したドメインで名前付きトンネルを使うか、VPS（下記）にします。
- PCの電源を切ると使えなくなります。演習の時間だけ起動しておく使い方に向いています。
- 中継サーバーが乗っ取られると、そのPCがつながっているネットワークにも影響し得ます。演習専用のPCを使い、学校で使う場合は管理者の許可を取ってください。
- Windows・Mac の Docker Desktop では gVisor が使えません（隔離はDockerの標準機能のみ）。

## 招待コード

講師が中継サーバーのある端末で発行し、参加者に配ります。参加者はBlue画面の「調査用ターミナル」に入力します。

**Windows では `招待コード.cmd` をダブルクリック**すると、メニューから作成・一覧・無効化ができます（作ったコードはクリップボードにコピーされます）。コマンドで行う場合は次のとおりです。

```bash
# 作成（使える演習の数・有効期限・メモ）。コードは作成時に一度だけ表示されます
docker compose exec gateway node src/invites.mjs create --max-exercises 10 --hours 48 --note "1年A組"
# 一覧（使用状況・期限）
docker compose exec gateway node src/invites.mjs list
# 無効化（使用中の参加者も次のコマンドから使えなくなる）
docker compose exec gateway node src/invites.mjs revoke <ID>
```

- 「使える演習の数」は、そのコードで作れる演習環境（コンテナ）の数です。同じ演習で再入力しても数は増えません。
- `docker-compose.tunnel.yml` や `docker-compose.local.yml` で起動した場合は、`docker compose -f docker-compose.yml -f <その設定ファイル> exec …` の形で実行します。

## VPSで公開する場合

### 用意するもの

- Ubuntu 24.04 などのVPS（1コア・2GBメモリ程度から。演習専用にし、他のシステムと同居させない）
- ドメイン名（例: `range.example.jp`）。DNSのAレコードをVPSのIPアドレスに向ける

### かんたん手順（おすすめ）：1コマンドで構築

`deploy/setup.sh` が、下の「手順」1〜4（OSの更新、ファイアウォール、SSHの強化、Docker、gVisor、起動、HTTPS）と、公開前の確認（自己診断10項目）をまとめて行います。

1. Ubuntu 24.04 のVPSを作成する（作成時にSSH公開鍵を登録する）
2. ドメインのAレコードを、VPSのIPアドレスに向ける
3. VPSにSSHで入り、次を実行する

```bash
git clone <このリポジトリのURL> hospital && cd hospital/range-gateway
sudo RANGE_DOMAIN=range.example.jp \
     ALLOWED_ORIGINS=https://your-app.vercel.app \
     ADMIN_IP=<自分のIPアドレス> \
     bash deploy/setup.sh
```

4. 最後に表示される `RANGE_GATEWAY_URL` をVercelの環境変数に追加して再デプロイし、表示された手順で招待コードを作る

途中で止まった場合は、表示されたエラーを直して同じコマンドをもう一度実行してください（済んだ作業は飛ばします）。`ADMIN_IP` は、https://api.ipify.org を開くと分かります（学校や自宅の回線が変わるとSSHできなくなるので、固定でない場合は省略し、後で絞ってください）。

### 手順（個別に行う場合）

#### 1. サーバーの準備

```bash
# 自動セキュリティ更新
sudo apt update && sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades

# Docker（公式の手順）
curl -fsSL https://get.docker.com | sudo sh

# ファイアウォール：SSHは管理者のIPだけ、HTTP/HTTPSは全体
sudo ufw default deny incoming
sudo ufw allow from <管理者のIPアドレス> to any port 22 proto tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

SSHはパスワードログインを無効にし、鍵認証だけにしてください（`/etc/ssh/sshd_config` の `PasswordAuthentication no`）。

#### 2. gVisor を入れる（強く推奨）

コンテナからサーバー本体への侵入対策が大きく強くなります。

```bash
# https://gvisor.dev/docs/user_guide/install/ の手順で runsc をインストールしたあと
sudo runsc install
sudo systemctl restart docker
docker run --rm --runtime=runsc hello-world   # 動作確認
```

入れたら、`.env` に `RANGE_RUNTIME=runsc` を設定します。

#### 3. 配置と設定

```bash
git clone <このリポジトリ> && cd <リポジトリ>/range-gateway
cp .env.example .env
openssl rand -hex 32    # 出力を RANGE_SESSION_SECRET に使う（このサーバーだけに置く）
nano .env               # RANGE_DOMAIN, RANGE_SESSION_SECRET, ALLOWED_ORIGINS を記入
```

`ALLOWED_ORIGINS` には、VercelのアプリのURLを `https://...` から書きます（末尾の `/` は付けない）。

#### 4. 演習用イメージを作って起動

```bash
docker build -t hospital-range-shell:1 range-image/
docker compose up -d --build
curl https://<RANGE_DOMAIN>/healthz     # {"ok":true} が返れば起動完了
```

#### 5. Vercel側の設定

Vercelのプロジェクトの「Settings → Environment Variables」に次を追加し、再デプロイします。

| 名前 | 値 |
|---|---|
| `RANGE_GATEWAY_URL` | `https://<RANGE_DOMAIN>` |

設定すると、Blue画面に「調査用ターミナル」が表示されます。設定しなければ表示されず、演習はこれまでどおり行えます。

## 公開前の確認

演習を開始し、Blue画面のターミナルで次を試します。

| 入力 | 期待する結果 |
|---|---|
| `help` | 使えるコマンドの一覧が出る |
| `ls /var/log/range` | ホストごとのログファイルが並ぶ |
| `grep -i fail /var/log/range/*.log` | 演習の進行に応じた行が出る |
| `rm -rf /`、`bash`、`curl ...` | 「使えません」と表示される |
| `ls; id`、`cat a > b` | 「使えません」と表示される |
| `cat /etc/shadow` | Permission denied |

サーバー上では、コンテナの設定を確認します。

```bash
docker ps --filter label=hospital-range=1
docker inspect <コンテナ名> --format 'net={{.HostConfig.NetworkMode}} ro={{.HostConfig.ReadonlyRootfs}} caps={{.HostConfig.CapDrop}} runtime={{.HostConfig.Runtime}}'
# → net=none ro=true caps=[ALL] runtime=runsc（gVisorを入れた場合）
```

## 運用

```bash
docker compose logs -f gateway                   # 実行されたコマンドの記録
docker ps --filter label=hospital-range=1        # 動いている演習コンテナ
docker rm -f $(docker ps -aq --filter label=hospital-range=1)   # 演習コンテナをすべて削除
```

- 新規作成を緊急で止める：`.env` に `CREATION_DISABLED=1` を設定して `docker compose up -d`
- 入場券の秘密鍵を変える：`.env` の `RANGE_SESSION_SECRET` を変えて `docker compose up -d`（発行済みの入場券はすべて無効になり、参加者は招待コードを再入力）
- クラウドの予算アラートを設定しておくと、想定外の利用に気づけます

## まだない対策（今後の課題）

- **講師用の管理画面**：招待コードの発行は、今はコマンドか `招待コード.cmd` で行います。
- **シナリオ専用のログ**：今のログは、通常の動作の記録に、発生したアラートの行を混ぜて作っています。シナリオごとの本物らしい生ログ（認証ログ、Webアクセスログなど）は、今後追加できます。

## 開発

```bash
npm test    # 依存パッケージなし。Docker不要（Dockerの呼び出しは偽物に差し替えて検証）
```
