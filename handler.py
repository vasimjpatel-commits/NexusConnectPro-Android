import runpod

def handler(job):
    return {"status": "ok", "input": job.get("input", {})}

if __name__ == "__main__":
    runpod.serverless.start({"handler": handler})
