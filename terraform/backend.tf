terraform {
  backend "s3" {
    bucket = "tf-versions"
    key    = "state-3"
    region = "us-east-1"
  }
}