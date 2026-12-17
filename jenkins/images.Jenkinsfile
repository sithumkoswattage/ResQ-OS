// Pipeline 1: build the backend and frontend images and push them to Docker Hub.
// Jenkins credential needed: "DOCKER_HUB" (Username with password; use a Docker Hub access token).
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

        // Runs every backend test, including the API tests that need a database.
        // MongoDB and Node run in temporary containers, so the agent only needs Docker.
        // A failed test stops the pipeline before any image is built or pushed.
        stage('Run Backend Tests') {
            steps {
                sh '''
                    NAME="resqos-test-$BUILD_NUMBER"

                    cleanup() {
                        docker rm -f -v "$NAME-mongo" >/dev/null 2>&1 || true
                        docker network rm "$NAME" >/dev/null 2>&1 || true
                    }
                    trap cleanup EXIT
                    cleanup

                    docker network create "$NAME"
                    docker run -d --name "$NAME-mongo" --network "$NAME" mongo:7

                    tries=0
                    until docker exec "$NAME-mongo" mongosh --quiet --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; do
                        tries=$((tries + 1))
                        if [ "$tries" -ge 30 ]; then
                            echo "MongoDB did not start"
                            docker logs --tail 30 "$NAME-mongo"
                            exit 1
                        fi
                        sleep 2
                    done

                    tar -C backend --exclude=./node_modules --exclude=./.env -cf - . |
                      docker run --rm -i --network "$NAME" \
                        -e TEST_MONGO_URI="mongodb://$NAME-mongo:27017" \
                        node:22-alpine \
                        sh -ec 'mkdir /app; cd /app; tar xf -; npm ci --no-audit --no-fund; npm test'
                '''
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
