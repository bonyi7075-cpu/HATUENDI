output "web_url" { value = "https://${aws_lb.main.dns_name}" }
output "load_balancer_dns" { value = aws_lb.main.dns_name }
output "api_ecr_repository" { value = aws_ecr_repository.api.repository_url }
output "web_ecr_repository" { value = aws_ecr_repository.web.repository_url }
output "database_endpoint" { value = aws_db_instance.main.address }
output "media_bucket" { value = aws_s3_bucket.media.bucket }
output "ecs_cluster" { value = aws_ecs_cluster.main.name }
output "app_secret_arn" { value = aws_secretsmanager_secret.app.arn }
