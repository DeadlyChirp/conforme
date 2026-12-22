from unittest.mock import MagicMock
client = MagicMock()
client.chat.completions.create.return_value = "ok"
assert client.chat.completions.create() == "ok"
