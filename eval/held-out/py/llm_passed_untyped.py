class Pipeline:
    def __init__(self, llm):
        self.llm = llm

    def run(self, docs):
        return [self.llm.invoke(d) for d in docs]  #@ llm
