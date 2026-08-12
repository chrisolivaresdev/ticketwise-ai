#!/bin/sh
set -e

IN=/etc/alertmanager/config.yml
OUT=/tmp/alertmanager.yml

cp "$IN" "$OUT"

for var in SMTP_HOST SMTP_PORT SMTP_FROM SMTP_USERNAME SMTP_PASSWORD SMTP_TLS ALERT_EMAIL_TO; do
    eval "val=\$$var"
    esc=$(printf '%s\n' "$val" | sed -e 's/[\/&]/\\&/g')
    sed -i "s|{{ \\.Env\\.$var }}|$esc|g" "$OUT"
done

exec /bin/alertmanager --config.file="$OUT" --storage.path=/alertmanager
