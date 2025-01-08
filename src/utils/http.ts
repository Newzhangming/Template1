
async function post (gptUrl: string, gptKey: string, input: string) {
  const response = await fetch(gptUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${gptKey}`,
    },
    body: JSON.stringify({ messages: [{ role: "user", content: input }] })
  });
  return response.json();
}

export { post };
