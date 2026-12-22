class Completions:
    def create(self, **kw):
        return kw
class Chat:
    completions = Completions()
class Fake:
    chat = Chat()
Fake().chat.completions.create(model="x", messages=[])
