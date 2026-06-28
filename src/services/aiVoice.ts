export const generateSystemVoice = async (actionContext: string): Promise<string> => {
  try {
    // Note: 10.0.2.2 is the alias for the host loopback interface (localhost) on Android emulator.
    // If running on a physical device, replace with your PC's local IP address (e.g. 192.168.1.X)
    const OLLAMA_URL = 'http://10.0.0.182:11434/api/generate';
    
    const prompt = `You are a cold, intense, minimal System Voice from a gamified leveling system (like Solo Leveling).
A user just completed this action: "${actionContext}".
Give a very brief, direct, system-style confirmation message. 
Examples: 
- "Quest Assigned: Focus Trial. Reward: +40 XP."
- "Level Up. Your discipline has increased."
Do not add extra conversational text. Only the system message.`;

    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3', // or 'phi3', whatever is available locally
        prompt: prompt,
        stream: false
      })
    });

    if (!response.ok) {
        throw new Error('Ollama not reachable');
    }

    const data = await response.json();
    return data.response.trim();
  } catch (error) {
    console.error('AI Voice Error:', error);
    // Fallback if offline or Ollama not running
    if (actionContext.includes("Level Up")) {
        return "Level Up. Your stats have increased.";
    } else if (actionContext.includes("Quest Complete")) {
        return "Quest Complete. XP awarded.";
    }
    return "System action registered.";
  }
};
