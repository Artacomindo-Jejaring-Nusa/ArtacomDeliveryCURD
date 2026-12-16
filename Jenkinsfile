pipeline {
    agent any

    environment {
        DOCKER_REGISTRY = 'registry.internal.local'
        IMAGE_TAG       = "${env.GIT_COMMIT?.take(7) ?: 'latest'}"
        APP_URL_HEALTH  = 'http://localhost/api/health'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Test & Lint') {
            steps {
                dir('backend') {
                    sh 'composer install --no-interaction --prefer-dist'
                    sh './vendor/bin/pint --test'
                    sh 'php artisan test'
                }
            }
        }

        stage('Frontend Lint, Type-Check & Build') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                    sh 'npm run lint'
                    sh 'npx tsc --noEmit'
                    sh 'npm run build'
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh "docker build -t ${DOCKER_REGISTRY}/delivery-tracker-app:${IMAGE_TAG} ./backend"
                sh "docker build -t ${DOCKER_REGISTRY}/delivery-tracker-web:${IMAGE_TAG} -f ./frontend/Dockerfile ."
            }
        }

        stage('Push Docker Images') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'main'
                }
            }
            steps {
                sh "docker push ${DOCKER_REGISTRY}/delivery-tracker-app:${IMAGE_TAG}"
                sh "docker push ${DOCKER_REGISTRY}/delivery-tracker-web:${IMAGE_TAG}"
            }
        }

        stage('Deploy Staging') {
            when { branch 'develop' }
            steps {
                sh '''
                    export PREV_TAG=$(docker inspect --format='{{.Config.Image}}' $(docker compose ps -q app) 2>/dev/null | awk -F: '{print $NF}' || echo "latest")
                    docker compose pull
                    docker compose up -d
                    docker compose exec -T app php artisan migrate --force
                '''
            }
        }

        stage('Deploy Production') {
            when { branch 'main' }
            steps {
                input message: 'Setujui deploy ke Production?', ok: 'Deploy'
                sh '''
                    export PREV_TAG=$(docker inspect --format='{{.Config.Image}}' $(docker compose ps -q app) 2>/dev/null | awk -F: '{print $NF}' || echo "latest")
                    docker compose pull
                    docker compose up -d
                    docker compose exec -T app php artisan migrate --force
                '''
            }
        }

        stage('Health Check & Rollback') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'main'
                }
            }
            steps {
                sh '''
                    for i in $(seq 1 10); do
                        if curl -fsS "${APP_URL_HEALTH}" | grep -q '"status":"ok"'; then
                            echo "Health check passed."
                            exit 0
                        fi
                        sleep 3
                    done
                    echo "Health check failed! Rolling back to ${PREV_TAG:-latest}..."
                    IMAGE_TAG=${PREV_TAG:-latest} docker compose up -d
                    exit 1
                '''
            }
        }
    }
}
