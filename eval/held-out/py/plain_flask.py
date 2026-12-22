from flask import Flask, request
app = Flask(__name__)
@app.post("/chat")
def chat():
    message = request.json["message"]
    app.logger.info(message)
    return {"reply": message.upper()}
