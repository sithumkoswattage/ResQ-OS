// Pipeline 1: build the backend and frontend imags and push them to Docker Hub.
// Jenkins credential needed: "dockerhub-creds" (Username with password; use a Docker Hub access token).
pipeline {
    agent {
        label 'rootless-docker'
    }

    parameters {
        string(
            name: 'DOCKERHUB_USER',
            defaultValue: 'amandiii',
            description: 'Docker Hub username'
        )
    }

    environment {
        TAG = "${BUILD_NUMBER}"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Backend Image') {
            steps {
                sh '''
                    docker build \
                      -t $DOCKERHUB_USER/resq-os-backend:$TAG \
                      -t $DOCKERHUB_USER/resq-os-backend:latest \
                      backend
                '''
            }
        }

        stage('Build Frontend Image') {
            steps {
                sh '''
                    docker build \
                      -t $DOCKERHUB_USER/resq-os-frontend:$TAG \
                      -t $DOCKERHUB_USER/resq-os-frontend:latest \
                      frontend
                '''
            }
        }

        stage('Push Images to Docker Hub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'DOCKER_HUB',
                        usernameVariable: 'HUB_USER',
                        passwordVariable: 'HUB_TOKEN'
                    )
                ]) {
                    sh '''
                        test -n "$DOCKERHUB_USER" || exit 1

                        if [ "$DOCKERHUB_USER" != "$HUB_USER" ]; then
                            echo "Docker Hub username does not match Jenkins credentials"
                            exit 1
                        fi

                        echo "$HUB_TOKEN" | docker login \
                          -u "$HUB_USER" --password-stdin

                        docker push $DOCKERHUB_USER/resq-os-backend:$TAG
                        docker push $DOCKERHUB_USER/resq-os-backend:latest

                        docker push $DOCKERHUB_USER/resq-os-frontend:$TAG
                        docker push $DOCKERHUB_USER/resq-os-frontend:latest

                        docker logout
                    '''
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
        }

        success {
            echo "Both images successfully pushed. Tag: ${env.TAG}"
        }
    }
}
