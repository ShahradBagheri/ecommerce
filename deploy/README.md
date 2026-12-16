# GitHub Actions and VPS deployment

Pull requests to `main` and pushes to `main` run the Spring API, React storefront, and Angular checks. They publish an executable API JAR and static bundles for the React storefront and Angular admin. CI also builds and exercises the Angular storefront preview. The production job uses the artifacts from that workflow run.

Production uses [the storefront](https://46.249.111.55/) on port 443 and [the admin](https://46.249.111.55:8443/) on port 8443. Nginx serves each app and proxies its API on the same origin. The distinct proxy paths keep both refresh cookies scoped to their respective API paths. The Spring API listens on loopback.

## Prepare the Ubuntu server

Use the hosting console to verify the server's ED25519 host key before configuring SSH. The following commands assume a fresh Ubuntu server and that these deployment files are in your working directory. Allow inbound SSH and TCP 80, 443, and 8443 in the host and provider firewalls. Install Java 17, PostgreSQL, Nginx, and Certbot 5.4 or newer.

Create an `ecommerce` PostgreSQL database owned by a dedicated login. Set the database password interactively with `\password` in `psql`. On a fresh database the API initializes its schema. Database contents and uploads persist across releases.

```bash
sudo useradd --system --shell /usr/sbin/nologin ecommerce-api
sudo useradd --system --home-dir /var/lib/ecommerce-deploy --shell /bin/bash ecommerce-deploy
sudo install -d -m 0755 /var/lib/ecommerce-deploy
sudo install -d -m 0755 /var/lib/ecommerce-deploy/.ssh
sudo install -d -o ecommerce-deploy -g ecommerce-deploy -m 0755 /srv/ecommerce /srv/ecommerce/releases
sudo install -d -m 0750 /etc/ecommerce
sudo install -m 0755 deploy/ecommerce-deploy /usr/local/bin/ecommerce-deploy
sudo install -m 0644 deploy/ecommerce-api.service /etc/systemd/system/ecommerce-api.service
sudoedit /etc/ecommerce/backend.env
sudo chmod 600 /etc/ecommerce/backend.env
sudo visudo -f /etc/sudoers.d/ecommerce-deploy
sudo systemctl daemon-reload
sudo systemctl enable ecommerce-api.service
```

Set `SPRING_DATASOURCE_URL=jdbc:postgresql://127.0.0.1:5432/ecommerce` in `backend.env`, along with `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `JWT_SECRET`. Generate the JWT secret on the server with `openssl rand -base64 48`. Grant the deploy account only the service commands below in its sudoers file.

```text
ecommerce-deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart ecommerce-api.service, /usr/bin/systemctl stop ecommerce-api.service
```

Generate a dedicated ED25519 key pair for GitHub Actions. Install its public key in the root-owned `/var/lib/ecommerce-deploy/.ssh/authorized_keys`, using the full public-key line after the restriction prefix below. The file should be readable by the deploy account and writable only by root.

```text
restrict,command="/usr/local/bin/ecommerce-deploy" ssh-ed25519 <public-key-data>
```

## Enable HTTPS for the IP address

Enable only the first `server` block of `ecommerce.nginx.conf` initially so Nginx can serve the ACME challenge before the certificate exists. On a fresh install, disable the packaged default site and enable the Ecommerce site in `sites-enabled`. Then issue the certificate and install the full configuration. The short-lived certificate needs automated renewal and an Nginx reload after renewal. [Let's Encrypt IP certificates with Certbot](https://letsencrypt.org/2026/03/11/shorter-certs-certbot/)

```bash
sudo install -d -m 0755 /var/www/ecommerce-acme
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --preferred-profile shortlived --webroot \
  --webroot-path /var/www/ecommerce-acme --ip-address 46.249.111.55
sudo install -m 0644 deploy/ecommerce.nginx.conf /etc/nginx/sites-available/ecommerce
sudo nginx -t && sudo systemctl reload nginx
sudo install -d /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\n/usr/bin/systemctl reload nginx\n' | sudo tee /etc/letsencrypt/renewal-hooks/deploy/reload-nginx >/dev/null
sudo chmod 755 /etc/letsencrypt/renewal-hooks/deploy/reload-nginx
sudo certbot renew --dry-run
```

Confirm the Certbot installation schedules renewal at least twice daily.

## Connect GitHub Actions

Create a GitHub Actions environment named `production`. Add the dedicated private key as its `DEPLOY_SSH_KEY` secret. Add `DEPLOY_KNOWN_HOSTS` as an environment variable containing `46.249.111.55 ssh-ed25519 <public-host-key-data>`, using the key from `/etc/ssh/ssh_host_ed25519_key.pub` via the trusted console. Add `PRODUCTION_DEPLOY_ENABLED=true` as a **repository** Actions variable once the server is ready. A successful push to `main` or a manual run on `main` will then deploy. [GitHub deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

The deploy command serializes updates and switches a symlink to the new release. It restores the previous binaries if the API fails its PostgreSQL-backed check. The GitHub job then verifies both public HTTPS sites and their API routes. Binary rollback preserves database and upload changes. Old releases are retained under `/srv/ecommerce/releases` for inspection and can be pruned according to available disk space.
