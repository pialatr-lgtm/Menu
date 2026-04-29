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

    if (!url || !url.includes('picnicinternational.com')) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid URL' }) };
    }

    const fetchOptions = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-picnic-agent': '30100;1.15.233-15765',
        'x-picnic-did': '3C417201548B2E3B',
        ...reqHeaders,
      },
    };

    if (body && method !== 'GET') {
      fetchOptions.body = JSON.stringify(body);
    }

    console.log('Picnic request:', method, url);
    console.log('Headers sent:', JSON.stringify(fetchOptions.headers));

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

    console.log('Picnic response status:', response.status);
    console.log('Picnic response body:', JSON.stringify(responseBody).slice(0, 500));
    console.log('Picnic auth header returned:', responseHeaders['x-picnic-auth'] || 'NONE');

    return {
      statusCode: response.status,
      headers: {
        ...headers,
        'x-picnic-auth': responseHeaders['x-picnic-auth'] || '',
      },
      body: JSON.stringify({ 
        data: responseBody, 
        picnicAuth: responseHeaders['x-picnic-auth'] || '',
        status: response.status
      }),
    };
  } catch (err) {
    console.error('Proxy error:', err.message);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
