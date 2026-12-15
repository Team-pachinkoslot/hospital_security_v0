#!/usr/bin/env bash
# Sets up the exercise server on a fresh Ubuntu 22.04 / 24.04 VPS, in one go:
#   OS updates, firewall, SSH hardening, Docker, gVisor, the gateway stack,
#   HTTPS, and a self-test. Safe to run again (it skips what is already done).
#
# Usage (as a sudo-capable user, from the range-gateway directory):
#   sudo RANGE_DOMAIN=range.example.jp \
#        ALLOWED_ORIGINS=https://your-app.vercel.app \
#        ADMIN_IP=203.0.113.10 \
#        bash deploy/setup.sh
#
# RANGE_DOMAIN     DNS name whose A record points to this server (for HTTPS)
# ALLOWED_ORIGINS  the Vercel app URL(s), comma separated
# ADMIN_IP         optional: only this IP may use SSH (recommended)
set -euo pipefail

cd "$(dirname "$0")/.."
log() { printf '\n\033[1;34m== %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mエラー: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die 'sudo で実行してください'
[ -f docker-compose.yml ] || die 'range-gateway ディレクトリの中で実行してください'
. /etc/os-release
[ "${ID:-}" = ubuntu ] || die "Ubuntu を想定しています（検出: ${ID:-unknown}）"
: "${RANGE_DOMAIN:?RANGE_DOMAIN を指定してください（例: range.example.jp）}"
: "${ALLOWED_ORIGINS:?ALLOWED_ORIGINS を指定してください（例: https://your-app.vercel.app）}"
case "$ALLOWED_ORIGINS" in https://*) ;; *) die 'ALLOWED_ORIGINS は https:// で始めてください' ;; esac
ADMIN_IP="${ADMIN_IP:-}"

log 'DNS の確認'
server_ip="$(curl -fsS4 https://api.ipify.org || true)"
dns_ip="$(getent ahostsv4 "$RANGE_DOMAIN" | awk 'NR==1{print $1}' || true)"
echo "このサーバー: ${server_ip:-不明} / ${RANGE_DOMAIN}: ${dns_ip:-未登録}"
if [ -n "$server_ip" ] && [ "$server_ip" != "$dns_ip" ]; then
  die "${RANGE_DOMAIN} の A レコードを ${server_ip} に向けてから、もう一度実行してください（HTTPS証明書の取得に必要）"
fi

log 'OS の更新と自動セキュリティ更新'
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get upgrade -yq
apt-get install -yq unattended-upgrades ufw curl ca-certificates gnupg openssl
dpkg-reconfigure -f noninteractive unattended-upgrades

log 'ファイアウォール（受信は SSH・80・443 のみ）'
ufw default deny incoming
ufw default allow outgoing
if [ -n "$ADMIN_IP" ]; then
  ufw allow from "$ADMIN_IP" to any port 22 proto tcp
else
  echo '注意: ADMIN_IP 未指定のため、SSH を全体に開けています（後で絞ることを推奨）'
  ufw allow 22/tcp
fi
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

log 'SSH の強化（パスワードログインを無効化）'
sudo_user="${SUDO_USER:-root}"
user_home="$(getent passwd "$sudo_user" | cut -d: -f6)"
if [ -s "$user_home/.ssh/authorized_keys" ] || [ -s /root/.ssh/authorized_keys ]; then
  cat > /etc/ssh/sshd_config.d/90-range-hardening.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
  # Reload only if the resulting config is valid; otherwise undo, so SSH keeps working.
  if sshd -t; then
    systemctl reload ssh 2>/dev/null || systemctl reload sshd
  else
    rm -f /etc/ssh/sshd_config.d/90-range-hardening.conf
    echo '注意: SSH 設定の検証に失敗したため、変更を取り消しました'
  fi
else
  echo '注意: SSH 公開鍵が見つからないため、締め出し防止のためパスワードログインは残しました'
fi

log 'Docker'
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

log 'gVisor（コンテナの隔離を強化）'
if ! command -v runsc >/dev/null; then
  curl -fsSL https://gvisor.dev/archive.key | gpg --dearmor --yes -o /usr/share/keyrings/gvisor-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/gvisor-archive-keyring.gpg] https://storage.googleapis.com/gvisor/releases release main" \
    > /etc/apt/sources.list.d/gvisor.list
  apt-get update -q
  apt-get install -yq runsc
fi
runsc install
systemctl restart docker
docker run --rm --runtime=runsc --network none hello-world >/dev/null && echo 'gVisor: OK'

log '設定ファイル（.env）'
if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s|^RANGE_SESSION_SECRET=.*|RANGE_SESSION_SECRET=$(openssl rand -hex 32)|" .env
fi
set_env() { if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >> .env; fi; }
set_env RANGE_DOMAIN "$RANGE_DOMAIN"
set_env ALLOWED_ORIGINS "$ALLOWED_ORIGINS"
set_env RANGE_RUNTIME runsc
chmod 600 .env

log '演習用イメージと中継サーバーの起動'
docker build -q -t hospital-range-shell:1 range-image/
docker compose up -d --build

log 'HTTPS で応答するまで待機（証明書の取得）'
for i in $(seq 1 60); do
  if curl -fsS "https://${RANGE_DOMAIN}/healthz" >/dev/null 2>&1; then echo 'HTTPS: OK'; break; fi
  [ "$i" -eq 60 ] && die "https://${RANGE_DOMAIN}/healthz に接続できません。docker compose logs caddy を確認してください"
  sleep 5
done

log '自己診断'
set +e
output="$(docker compose exec -T gateway node --input-type=module < deploy/selftest.mjs)"
status=$?
set -e
echo "$output" | grep -v '^SELFTEST_EXERCISE='
exercise="$(echo "$output" | sed -n 's/^SELFTEST_EXERCISE=//p')"
container="$(docker ps -q --filter "label=hospital-range.exercise=${exercise}" | head -1)"
if [ -n "$container" ]; then
  docker inspect "$container" --format 'コンテナ設定: runtime={{.HostConfig.Runtime}} network={{.HostConfig.NetworkMode}} readonly={{.HostConfig.ReadonlyRootfs}} caps={{.HostConfig.CapDrop}}'
  runtime="$(docker inspect "$container" --format '{{.HostConfig.Runtime}}')"
  docker rm -f "$container" >/dev/null
  [ "$runtime" = runsc ] || { echo 'NG   gVisor で動いていません'; status=1; }
fi
[ "$status" -eq 0 ] || die '自己診断に失敗しました。上の NG の項目を確認してください'

cat <<EOF

========================================================================
 演習用サーバーの準備ができました。

 1) Vercel の「Settings → Environment Variables」に次を追加し、再デプロイ

      RANGE_GATEWAY_URL = https://${RANGE_DOMAIN}

 2) 参加者に配る招待コードを作る（例: 10演習まで・48時間有効）

      docker compose exec gateway node src/invites.mjs create --max-exercises 10 --hours 48 --note "演習A"
========================================================================
EOF
