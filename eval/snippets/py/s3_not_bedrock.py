import boto3
s3 = boto3.client("s3")
s3.put_object(Bucket="b", Key="k", Body=b"")
