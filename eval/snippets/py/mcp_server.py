from mcp.server.fastmcp import FastMCP
mcp = FastMCP("demo")
@mcp.tool()  #@ tool
def add(a: int, b: int) -> int:
    return a + b
