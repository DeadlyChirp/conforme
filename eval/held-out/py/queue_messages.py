import pika
channel = pika.BlockingConnection().channel()
channel.basic_publish(exchange="", routing_key="candidates", body="{}")
