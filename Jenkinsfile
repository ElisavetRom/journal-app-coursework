pipeline {
    agent any

    environment {
        REGISTRY = "localhost:5000"
    }

    stages {
        stage('1. Сборка Docker-образов') {
            steps {
                echo 'Сборка образов из исходного кода (TypeScript)...'
                sh 'docker-compose build'
            }
        }

        stage('2. Публикация в локальный Registry') {
            steps {
                echo 'Отправка образов в реестр...'
                sh 'docker tag journal-app-catalog:latest localhost:5000/journal-app-catalog:latest'
                sh 'docker push localhost:5000/journal-app-catalog:latest'
                
                sh 'docker tag journal-app-gateway:latest localhost:5000/journal-app-gateway:latest'
                sh 'docker push localhost:5000/journal-app-gateway:latest'
                
                sh 'docker tag journal-app-subscription:latest localhost:5000/journal-app-subscription:latest'
                sh 'docker push localhost:5000/journal-app-subscription:latest'
            }
        }

        stage('3. Развертывание в Kubernetes') {
            steps {
                echo 'Применение манифестов K8s...'
                sh 'kubectl apply -f k8s/'
            }
        }

        stage('4. Проверка статуса (Self-healing)') {
            steps {
                echo 'Проверка, что все поды запустились (rollout status)...'
                sh 'kubectl rollout status deployment/catalog'
                sh 'kubectl rollout status deployment/gateway'
                sh 'kubectl rollout status deployment/subscription'
                sh 'kubectl get pods'
            }
        }
    }

    post {
        success {
            echo 'Пайплайн выполнен успешно! Приложение развернуто в кластере.'
        }
        failure {
            echo 'Ошибка при выполнении пайплайна. Проверьте логи.'
        }
    }
}