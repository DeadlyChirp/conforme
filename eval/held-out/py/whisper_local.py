import whisper
model = whisper.load_model("base")  #@ local-model
print(model.transcribe("call.wav")["text"])  #@ log
