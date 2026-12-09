pipeline {
    agent any

    environment {
        REGISTRY = "localhost:5000"
    }

    stages {
        stage('1. Проверка кода и тестирование') {
            steps {
                echo 'Установка зависимостей и запуск юнит-тестов (Jest)...'
                sh 'npm install'
                sh 'npx jest'
            }
        }

        stage('2. Сборка Docker-образов') {
            steps {
                echo 'Сборка образов из исходного кода (TypeScript)...'
                sh 'docker-compose build'
            }
        }

        stage('3. Публикация в локальный Registry') {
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

        stage('4. Развертывание в Kubernetes') {
            steps {
                echo 'Применение манифестов K8s...'
                sh 'kubectl apply -f k8s/'
            }
        }

        stage('5. Проверка статуса (Self-healing)') {
            steps {
                echo 'Проверка, что все поды запустились...'
                sh 'kubectl rollout status deployment/catalog'
                sh 'kubectl rollout status deployment/gateway'
                sh 'kubectl rollout status deployment/subscription'
                sh 'kubectl get pods'
            }
        }
    }

    post {
        success {
            echo 'Пайплайн выполнен успешно! Тесты пройдены, приложение развернуто.'
        }
        failure {
            echo 'Ошибка на одном из этапов (тесты не пройдены или сбой сборки).'
        }
    }
}