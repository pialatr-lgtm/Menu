exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const { url, method = 'GET', headers: reqHeaders = {}, body } = JSON.parse(event.body);

    // Accept any Picnic country domain (nl, de, fr, be...)
    if (!url || !url.includes('picnicinternational.com')) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid URL' }) };
    }

    const fetchOptions = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-picnic-agent': '30100;1.15.233-15765',
        ...reqHeaders,
      },
    };

    if (body && method !== 'GET') {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    const responseHeaders = {};
    response.headers.forEach((value, key) => { responseHeaders[key] = value; });

    let responseBody;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      responseBody = await response.json();
    } else {
      responseBody = await response.text();
    }

    return {
      statusCode: response.status,
      headers: {
        ...headers,
        'x-picnic-auth': responseHeaders['x-picnic-auth'] || '',
      },
      body: JSON.stringify({ data: responseBody, picnicAuth: responseHeaders['x-picnic-auth'] || '' }),
    };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
