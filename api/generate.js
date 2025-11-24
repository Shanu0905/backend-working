if (!url) {
  return res.status(400).json({ error: 'Company URL is required' });
}

const researchResponse = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01'
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    tools: [{
      type: "web_search_20250305",
      name: "web_search"
    }],
    messages: [{
      role: 'user',
      content: `Research the company at ${url}. Find what they do, recent news from last 3 months, challenges, and key initiatives. Provide detailed summary.`
    }]
  })
});

if (!researchResponse.ok) {
  throw new Error('Research failed');
}

const researchData = await researchResponse.json();

let companyInfo = '';
for (const block of researchData.content) {
  if (block.type === 'text') {
    companyInfo += block.text + '\n';
  }
}

const serviceContext = userService 
  ? `The sender offers: ${userService}` 
  : 'The sender is reaching out for collaboration';

const emailResponse = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01'
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    messages: [{
      role: 'user',
      content: `Based on: ${companyInfo}\n\n${serviceContext}\n\nCreate 3 personalized cold emails with different angles. Use SPECIFIC recent information. Keep under 150 words. Include subject lines. Format as JSON: {"emails":[{"type":"Problem-Solver","subject":"...","body":"..."},{"type":"Opportunity-Based","subject":"...","body":"..."},{"type":"Value-First","subject":"...","body":"..."}]}`
    }]
  })
});

if (!emailResponse.ok) {
  throw new Error('Email generation failed');
}

const emailData = await emailResponse.json();

let emailText = '';
for (const block of emailData.content) {
  if (block.type === 'text') {
    emailText += block.text;
  }
}

const cleanedText = emailText.replace(/```json\n?|```\n?/g, '').trim();
const emails = JSON.parse(cleanedText);

return res.status(200).json({
  success: true,
  emails: emails.emails || emails
});