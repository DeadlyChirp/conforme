import anthropic
client = anthropic.Anthropic()
def grade(student_essay):
    msg = client.messages.create(model="claude-sonnet-5-5", max_tokens=5, messages=[{"role": "user", "content": student_essay}])  #@ llm data:learner
    mark = float(msg.content[0].text)
    logger.info("mark %s", mark)  #@ log
    return "pass" if mark >= 10 else "fail"  #@ decision
