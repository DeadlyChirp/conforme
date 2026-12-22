import boto3
bedrock = boto3.client("bedrock-runtime", region_name="eu-west-3")
bedrock.converse(modelId="mistral.mistral-large", messages=[])  #@ llm
