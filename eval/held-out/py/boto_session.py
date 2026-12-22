import boto3, json
session = boto3.Session(profile_name="prod")
rt = session.client(service_name="bedrock-runtime")
rt.invoke_model(modelId="anthropic.claude", body=json.dumps({}))  #@ llm
