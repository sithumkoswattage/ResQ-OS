// Pipeline 2: create the Azure infrastructure with Terraform, then deploy with Ansible.
// Jenkins credentials needed (all "Secret text"):
//   azure-client-id, azure-client-secret, azure-tenant-id, azure-subscription-id, resqos-jwt-secret
pipeline {
  agent {label 'rootless-docker'}
  parameters {
    string(name: 'DOCKERHUB_USER',
           defaultValue: 'amandiii',
           description: 'Your Docker Hub username')

    string(name: 'IMAGE_TAG',
           defaultValue: '',
           description: 'Required. Build number of the ResQ-OS-CI run to deploy, e.g. 8')

    string(name: 'SSH_SOURCE_ADDRESS_PREFIX',
           defaultValue: '',
           description: 'University public IPv4 address with /32')

    choice(name: 'ACTION',
           choices: ['apply', 'destroy'],
           description: 'destroy removes Azure infrastructure')
  }
  environment {
    ARM_CLIENT_ID       = credentials('azure-client-id')
    ARM_CLIENT_SECRET   = credentials('azure-client-secret')
    ARM_TENANT_ID       = credentials('azure-tenant-id')
    ARM_SUBSCRIPTION_ID = credentials('azure-subscription-id')
    TF_IN_AUTOMATION    = 'true'
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    // Deploy one exact CI build, never "latest", so it is always clear what is running.
    // Checked first, so a wrong number stops the run before Azure is touched.
    stage('Check image tag') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        sh '''
          case "$IMAGE_TAG" in
            ""|*[!0-9]*)
              echo "IMAGE_TAG must be a ResQ-OS-CI build number, for example 8 (got: '$IMAGE_TAG')"
              exit 1 ;;
          esac
          for IMAGE in resq-os-backend resq-os-frontend; do
            docker manifest inspect "$DOCKERHUB_USER/$IMAGE:$IMAGE_TAG" > /dev/null || {
              echo "Could not find $DOCKERHUB_USER/$IMAGE:$IMAGE_TAG on Docker Hub. Did ResQ-OS-CI build $IMAGE_TAG finish?"
              exit 1
            }
            echo "Found $DOCKERHUB_USER/$IMAGE:$IMAGE_TAG"
          done
        '''
      }
    }
    stage('Terraform init') {
      steps { dir('deploy/terraform') { sh 'terraform init -input=false' } }
    }
    stage('Terraform destroy') {
      when { expression { params.ACTION == 'destroy' } }
      steps {
        error('Destroy is temporarily disabled. Do not delete Azure resources during initial deployment.')
      }
    }
    stage('Terraform plan') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        dir('deploy/terraform') {
          withEnv(["TF_VAR_ssh_source_address_prefix=${params.SSH_SOURCE_ADDRESS_PREFIX}"]) {
            sh '''
              test -n "$TF_VAR_ssh_source_address_prefix" || {
                echo "SSH_SOURCE_ADDRESS_PREFIX is required"
                exit 1
              }
              terraform validate
              terraform plan -input=false -out=tfplan
            '''
          }
        }
      }
    }

    stage('Approve Azure infrastructure') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        input message: 'Review the Terraform plan. Approve creation of Azure resources?',
              ok: 'Approve and continue'
      }
    }

    stage('Terraform apply') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        dir('deploy/terraform') {
          sh 'terraform apply -input=false tfplan'
        }
      }
    }
    stage('Deploy with Ansible') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        withCredentials([string(credentialsId: 'resqos-jwt-secret', variable: 'JWT_SECRET')]) {
          sh '''
            test -n "$DOCKERHUB_USER" || { echo "Set DOCKERHUB_USER"; exit 1; }
            cd deploy/terraform
            IP=$(terraform output -raw public_ip)
            FQDN=$(terraform output -raw fqdn)
            USER=$(terraform output -raw admin_username)
            umask 077
            terraform output -raw ssh_private_key > ../ansible/key.pem
            cd ../ansible
            printf "[resqos]\\n%s ansible_user=%s ansible_ssh_private_key_file=key.pem\\n" "$IP" "$USER" > inventory.ini
            ansible-playbook -i inventory.ini playbook.yml \
              -e dockerhub_user="$DOCKERHUB_USER" \
              -e image_tag="$IMAGE_TAG" \
              -e jwt_secret="$JWT_SECRET" \
              -e public_url="http://$FQDN"
            echo "http://$FQDN" > ../../deployed_url.txt
          '''
        }
      }
    }
    stage('Smoke test') {
      when { expression { params.ACTION == 'apply' } }
      steps {
        sh 'curl -fsS "$(cat deployed_url.txt)/api/health"'
        echo "Live at: ${readFile('deployed_url.txt').trim()}"
      }
    }
  }
  post {
    always { sh 'rm -f deploy/ansible/key.pem deploy/ansible/inventory.ini' }
  }
}
