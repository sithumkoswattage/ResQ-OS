# ResQ-OS CD pipeline (Jenkins + Docker Hub + Terraform + Ansible + Azure)

```
Pipeline 1 (jenkins/images.Jenkinsfile): build backend + frontend images -> push to Docker Hub
Pipeline 2 (jenkins/deploy.Jenkinsfile): Terraform creates the Azure VM -> Ansible installs Docker and runs the stack
```
Result: the app at `http://resqos-xxxxx.<region>.cloudapp.azure.com` (port 80, MongoDB on the same VM).

## 1. Free accounts (one-time)
1. **Docker Hub**: sign up at hub.docker.com. Account Settings > Personal access tokens > create one (read/write).
2. **Azure**: sign up at azure.microsoft.com/free/students with your university email. No card, about $100 credit. (No student offer? The normal free account gives a B1s VM free for 12 months but asks for a card.)
3. **Service principal** (lets Jenkins act on Azure). In the Azure portal open Cloud Shell (Bash) and run:
   ```bash
   az ad sp create-for-rbac --name resqos-jenkins --role Contributor \
     --scopes /subscriptions/$(az account show --query id -o tsv)
   ```
   Note `appId` (client id), `password` (client secret), `tenant`, plus your subscription id (`az account show --query id -o tsv`).
   If the student tenant blocks this, run the Terraform/Ansible steps by hand after `az login` (see section 5).

## 2. Start Jenkins
To run Jenkins on your own machine (skip this if you already have a Jenkins server):
```bash
docker compose -f jenkins/docker-compose.yml up -d --build
docker compose -f jenkins/docker-compose.yml logs jenkins | grep -A2 password   # first-run unlock code
```
Open http://localhost:8080, install suggested plugins.

Both pipelines run on an agent with the label `rootless-docker`, so give that label to the node that should run them (Manage Jenkins > Nodes). The node needs Docker, Terraform, Ansible and curl.

## 3. Add credentials (Manage Jenkins > Credentials > Global)
| ID | Kind | Value |
|---|---|---|
| `DOCKER_HUB` | Username with password | Docker Hub user + access token |
| `azure-client-id` | Secret text | appId |
| `azure-client-secret` | Secret text | password |
| `azure-tenant-id` | Secret text | tenant |
| `azure-subscription-id` | Secret text | subscription id |
| `resqos-jwt-secret` | Secret text | output of `openssl rand -hex 32` |

## 4. Create the two pipelines
New Item > Pipeline > "Pipeline script from SCM" > Git > this repo, branch `main`:
- `ResQ-OS-CI`, script path `jenkins/images.Jenkinsfile`
- `ResQ-OS-CD`, script path `jenkins/deploy.Jenkinsfile`

Run `ResQ-OS-CI` first. `DOCKERHUB_USER` must match the username in the `DOCKER_HUB` credential. Then run `ResQ-OS-CD` with:

| Parameter | Value |
|---|---|
| `DOCKERHUB_USER` | Same username as in `ResQ-OS-CI` |
| `IMAGE_TAG` | Required. Build number of the `ResQ-OS-CI` run to deploy, e.g. `8`. `latest` is not accepted |
| `SSH_SOURCE_ADDRESS_PREFIX` | Required. Public IPv4 address of the Jenkins agent with `/32`, e.g. `203.0.113.10/32`. Only this address can SSH into the VM |

The pipeline first checks that both images with that build number are on Docker Hub, and stops if they are not. To roll back, run it again with an older build number.

Next it checks the Terraform formatting and configuration and the Ansible playbook syntax. If Terraform formatting fails, run `terraform fmt` in `deploy/terraform` and commit the result.

It then pauses after `terraform plan`: review the plan in the build log, then click **Approve and continue**. The last stage checks `/api/health` and prints the live URL.

Create the first admin (once):
```bash
ssh -i key.pem azureuser@<ip>      # key: `terraform output -raw ssh_private_key` in deploy/terraform
cd /opt/resqos && sudo docker compose exec backend node createAdmin.js
```

## 5. Manual run (no Jenkins)
```bash
az login
cd deploy/terraform && terraform init
terraform apply -var ssh_source_address_prefix=<your-public-ip>/32
terraform output -raw ssh_private_key > ../ansible/key.pem && chmod 600 ../ansible/key.pem
cd ../ansible
printf "[resqos]\n$(cd ../terraform && terraform output -raw public_ip) ansible_user=azureuser ansible_ssh_private_key_file=key.pem\n" > inventory.ini
ansible-playbook -i inventory.ini playbook.yml -e dockerhub_user=YOU -e image_tag=<ci-build-number> \
  -e jwt_secret=$(openssl rand -hex 32) -e public_url=http://$(cd ../terraform && terraform output -raw fqdn)
```

## Notes
- Terraform state lives in the Jenkins workspace (the `jenkins_home` volume when using the local Jenkins above). Keep that workspace, or Terraform will lose track of the resources it created.
- If apply says the VM size or region is unavailable, change `location` / `vm_size` in `deploy/terraform/variables.tf`.
- The pipeline has no destroy option, but changing Terraform settings can still replace the VM and its database. Read the plan before approving, and abort if it says "destroyed" or "must be replaced". When you're done with the project, delete the `resqos-rg` resource group in the Azure portal so credit isn't used. This permanently removes the VM and its database.
