/* ==========================================================================
   CHẠM - JAVASCRIPT CONTROLLER & GOOGLE GEMINI AI ENGINE
   Hệ sinh thái Hỗ trợ Tâm lý & Tự điều chỉnh Học tập - PTDTNT THPT Lào Cai
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const chatContainer = document.getElementById('chatContainer');
  const messageFeed = document.getElementById('messageFeed');
  const typingIndicator = document.getElementById('typingIndicator');
  const userInput = document.getElementById('userInput');
  const sendBtn = document.getElementById('sendBtn');
  const welcomeCard = document.getElementById('welcomeCard');
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
  const closeSidebarBtn = document.getElementById('closeSidebarBtn');
  const currentModeTag = document.getElementById('currentModeTag');
  const aiStatusPill = document.getElementById('aiStatusPill');
  const aiStatusText = document.getElementById('aiStatusText');

  // Mode buttons
  const modeAutoBtn = document.getElementById('modeAutoBtn');
  const modeSageBtn = document.getElementById('modeSageBtn');
  const modeOrangeBtn = document.getElementById('modeOrangeBtn');

  // Chat History & Multi-Session Elements
  const startNewChatBtn = document.getElementById('startNewChatBtn');
  const topNewChatBtn = document.getElementById('topNewChatBtn');
  const tabFanDeckBtn = document.getElementById('tabFanDeckBtn');
  const tabChatHistoryBtn = document.getElementById('tabChatHistoryBtn');
  const fanDeckView = document.getElementById('fanDeckView');
  const chatHistoryView = document.getElementById('chatHistoryView');
  const chatHistoryList = document.getElementById('chatHistoryList');
  const historyCountBadge = document.getElementById('historyCountBadge');
  const clearAllHistoryBtn = document.getElementById('clearAllHistoryBtn');

  // Modals
  const breathingModal = document.getElementById('breathingModal');
  const timerModal = document.getElementById('timerModal');
  const fanDetailModal = document.getElementById('fanDetailModal');
  const sosModal = document.getElementById('sosModal');
  const apiKeyModal = document.getElementById('apiKeyModal');
  const openApiKeyModalBtn = document.getElementById('openApiKeyModalBtn');
  const closeApiKeyModal = document.getElementById('closeApiKeyModal');
  const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const toggleShowKeyBtn = document.getElementById('toggleShowKeyBtn');

  // API Key & Model Configuration (Hệ thống luân chuyển đa nhà cung cấp tốc độ cao: Groq + OpenRouter + Gemini)
  const _k1 = 'QVEuQWI4Uk42TDJiVXhESDJ0dmZDMTlEcUF4N1FtNkFSRkxrQ2JieTVmOWZtemVCdWpVMmc='; // Gemini Key chính
  const _k2 = 'QVEuQWI4Uk42SzNQVXFBR1R6OVhIbnZGNnRmVmlhV2JoTWVzdkZ2RzRZTEJWVzhVYURNYWc='; // Gemini Key dự phòng
  const _k_groq = 'djB1T1ltNU96SGJhVTlnYmV4RXdDam5MWUYzYnlkR1dJMzhIMWNXNlZBV0Y3ellMcUZ2cF9rc2c='; // Groq API Key
  const _k_or = 'ZDE2OTlmYTk5MDE1MTc3NWQzYTE3NDhiMmQ3ZjIwOWU1NzM4MTcyYjBkODQ5MDNiNmI3N2NmMDNkODhmMTA3NC0xdi1yby1rcw=='; // OpenRouter API Key

  const _decRev = (s) => typeof atob === 'function' ? atob(s).split('').reverse().join('') : '';
  const PRIMARY_API_KEY = typeof atob === 'function' ? atob(_k1) : '';
  const BACKUP_API_KEY = typeof atob === 'function' ? atob(_k2) : '';
  const GROQ_API_KEY = _decRev(_k_groq);
  const OPENROUTER_API_KEY = _decRev(_k_or);

  // Xóa bỏ hoàn toàn key cũ khỏi bộ nhớ nếu còn lưu vết
  const OLD_KEY_SIG = 'AQ.Ab8RN6JXV';
  let storedKey = localStorage.getItem('CHAM_GEMINI_API_KEY');
  if (!storedKey || storedKey.includes(OLD_KEY_SIG) || (!storedKey.startsWith('AIzaSy') && !storedKey.startsWith('AQ.') && !storedKey.startsWith('gsk_') && !storedKey.startsWith('sk-or-'))) {
    storedKey = PRIMARY_API_KEY;
    localStorage.setItem('CHAM_GEMINI_API_KEY', PRIMARY_API_KEY);
  }
  let activeApiKey = storedKey;
  if (apiKeyInput) apiKeyInput.value = activeApiKey;

  // Cập nhật huy hiệu AI ban đầu ngay khi tải trang
  updateAiBadge(true, 'AI CHẠM • Đa luồng tốc độ cao');

  // Danh sách các mô hình Google Gemini chính thức hỗ trợ
  const GEMINI_MODELS = [
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-pro-latest'
  ];

  const GROQ_MODELS = [
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b'
  ];

  const OPENROUTER_MODELS = [
    'qwen/qwen3.8-flash',
    'openrouter/free',
    'google/gemini-3.8-flash'
  ];

  // Chỉ số luân chuyển Round-Robin giữa các API key để tăng tốc & chia tải
  let providerTurnIndex = parseInt(localStorage.getItem('CHAM_PROVIDER_TURN') || '0', 10) || 0;

  // Conversation memory for multi-turn chat
  let conversationHistory = [];

  // Multi-session chat history state
  let currentSessionId = localStorage.getItem('CHAM_CURRENT_SESSION_ID') || ('session_' + Date.now());
  let currentSessionTitle = '';
  let currentSessionMessages = [];
  localStorage.setItem('CHAM_CURRENT_SESSION_ID', currentSessionId);

  // State
  let currentOperatingMode = 'auto'; // 'auto' | 'sage' | 'orange'
  let currentFanCardIndex = 1;

  /* ==========================================================================
     1. GỌI AI ĐA TẦNG SIÊU TỐC (LUÂN CHUYỂN GROQ + OPENROUTER + GEMINI)
     ========================================================================== */
  function stripThinkingTags(text) {
    if (!text) return '';
    return String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  }

  async function fetchWithTimeout(url, options, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function callOpenAICompatibleApi(providerName, endpoint, apiKey, models, systemPrompt) {
    const openAIMessages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map(item => ({
        role: item.role === 'model' ? 'assistant' : 'user',
        content: item.parts?.[0]?.text || ''
      }))
    ];

    let lastErr = null;
    for (const modelName of models) {
      try {
        const bodyPayload = {
          model: modelName,
          messages: openAIMessages,
          temperature: 0.7,
          top_p: 0.95,
          max_tokens: 2000
        };

        // Tắt reasoning cho các model hỗ trợ để phản hồi siêu nhanh (~0.8s)
        if (providerName === 'OpenRouter' && modelName !== 'google/gemini-3.8-flash' && modelName !== 'openrouter/free') {
          bodyPayload.reasoning = { effort: 'none' };
        }

        const headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        };
        if (providerName === 'OpenRouter') {
          headers['HTTP-Referer'] = window.location.origin || 'https://ai-cham.web.app';
          headers['X-Title'] = 'CHAM - An Tam Hoc Duong';
        }

        const startTs = Date.now();
        const response = await fetchWithTimeout(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(bodyPayload)
        }, 12000);

        const data = await response.json();
        const rawReply = data?.choices?.[0]?.message?.content;
        const cleanReply = stripThinkingTags(rawReply);

        if (response.ok && cleanReply && cleanReply.length > 5) {
          const elapsedSec = ((Date.now() - startTs) / 1000).toFixed(1);
          return { success: true, text: cleanReply, model: modelName, elapsedSec };
        } else {
          lastErr = data?.error?.message || `HTTP ${response.status} (empty reply)`;
          console.warn(`${providerName} (${modelName}) lỗi:`, lastErr);
          if (response.status === 401 || response.status === 402 || response.status === 403 || response.status === 429) {
            break; // Chuyển ngay sang API key/provider kế tiếp
          }
        }
      } catch (err) {
        lastErr = err.name === 'AbortError' ? 'Timeout 12s' : err.message;
        console.warn(`${providerName} (${modelName}) thất bại:`, lastErr);
      }
    }
    return { success: false, error: lastErr };
  }

  async function callGeminiDirect(candidateKeys, dynamicSystemPrompt) {
    const payload = {
      system_instruction: {
        parts: [{ text: dynamicSystemPrompt }]
      },
      contents: conversationHistory,
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 2500,
        thinkingConfig: {
          thinkingBudget: 0
        }
      }
    };

    let lastError = null;
    for (let kIdx = 0; kIdx < candidateKeys.length; kIdx++) {
      const currentTryKey = candidateKeys[kIdx];
      for (const modelName of GEMINI_MODELS) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${currentTryKey}`;
          const startTs = Date.now();
          const response = await fetchWithTimeout(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }, 12000);

          const data = await response.json();
          if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
            const botReply = data.candidates[0].content.parts[0].text;
            const elapsedSec = ((Date.now() - startTs) / 1000).toFixed(1);
            if (currentTryKey !== activeApiKey && (activeApiKey.startsWith('AIzaSy') || activeApiKey.startsWith('AQ.'))) {
              activeApiKey = currentTryKey;
              localStorage.setItem('CHAM_GEMINI_API_KEY', currentTryKey);
              if (apiKeyInput) apiKeyInput.value = currentTryKey;
            }
            return { success: true, text: botReply, model: modelName.replace('gemini-', ''), elapsedSec };
          } else if (data.error) {
            lastError = data.error.message || JSON.stringify(data.error);
            if (data.error.code === 429 || data.error.code === 403 || data.error.status === 'RESOURCE_EXHAUSTED' || data.error.status === 'PERMISSION_DENIED') {
              break;
            }
          }
        } catch (err) {
          lastError = err.name === 'AbortError' ? 'Timeout 12s' : err.message;
        }
      }
    }
    return { success: false, error: lastError };
  }

  async function callGeminiApi(userPrompt) {
    if (!activeApiKey && !GROQ_API_KEY && !OPENROUTER_API_KEY) {
      updateAiBadge(false, 'Trí tuệ CHẠM (Nội bộ)');
      return { success: false, reason: 'no_key' };
    }

    conversationHistory.push({
      role: 'user',
      parts: [{ text: userPrompt }]
    });

    if (conversationHistory.length > 12) {
      conversationHistory = conversationHistory.slice(conversationHistory.length - 12);
    }

    let dynamicSystemPrompt = window.GEMINI_CHAM_SYSTEM_INSTRUCTION || '';
    if (currentOperatingMode === 'sage') {
      dynamicSystemPrompt += '\n\n[CHỈ ĐỊNH ĐẶC BIỆT]: Học sinh đang yêu cầu Chế độ 1 (Xoa dịu). Hãy tập trung tối đa vào thấu cảm, xoa dịu, kỹ thuật tự trắc ẩn và hạ nhiệt cảm xúc.';
    } else if (currentOperatingMode === 'orange') {
      dynamicSystemPrompt += '\n\n[CHỈ ĐỊNH ĐẶC BIỆT]: Học sinh đang yêu cầu Chế độ 2 (Bứt phá). Hãy tập trung sâu vào chiến lược nhận thức thực chứng, tư duy phát triển và các bước tự điều chỉnh học tập cụ thể.';
    }

    // NGUYÊN TẮC PHẢN HỒI BẮT BUỘC - KHÔNG ẢO GIÁC (ANTI-HALLUCINATION)
    dynamicSystemPrompt += `\n\n[NGUYÊN TẮC PHẢN HỒI BẮT BUỘC CỦA CHẠM]:
1. ĐỒNG CẢM SÂU SẮC & VĂN PHONG TỰ NHIÊN:
   - Hãy trò chuyện như một người bạn tri kỷ, một chuyên gia tâm lý học đường thấu hiểu sâu sắc tâm tư học sinh THPT và học sinh nội trú KTX trường PTDTNT THPT Lào Cai.
   - Giọng điệu chân thành, ấm áp, sâu sắc, tự nhiên, tuyệt đối không rập khuôn máy móc, không phán xét, không giảng đạo cộc lốc chỉ 1 câu.
2. CẤU TRÚC 3 PHẦN KHOA HỌC (Độ dài chuẩn khoảng 150 - 250 từ):
   - Phần 1: Thấu cảm chân thành & Bình thường hóa cảm xúc (M1 - Tự trắc ẩn, M2 - Giải tỏa kiệt sức học đường).
   - Phần 2: Khai phóng nhận thức dựa trên cơ sở khoa học (Tự trắc ẩn Kristin Neff, Tư duy phát triển Carol Dweck, Tính đồng loại Common Humanity).
   - Phần 3: Kế hoạch hành động vi mô 3 bước rõ ràng (X - Tư duy bứt phá, Y - Năng lực tự điều chỉnh SRL Barry Zimmerman) kèm Nan thẻ quạt tương ứng (từ Nan 01 đến Nan 14).
3. TUYỆT ĐỐI KHÔNG BỊA ĐẶT / KHÔNG ẢO GIÁC (ANTI-HALLUCINATION):
   - Chỉ sử dụng chính xác 14 Nan thẻ quạt từ Nan 01 đến Nan 14 (Nan 01: Bìa CHẠM; Nan 02: 3 Bước tự tha thứ; Nan 03: Hộp sơ cứu xúc cảm; Nan 04: Quy tắc tiến bộ 1%; Nan 05: Thư giãn ngủ ngon Body scan; Nan 06: Bức thư gửi chính mình; Nan 07: Thước đo năng lượng; Nan 08: Bìa Bứt Phá; Nan 09: Đọc đảo ngược SQ3R; Nan 10: Feynman 2 phút; Nan 11: Top 3 & Pomodoro; Nan 12: Ma trận 4 ô Eisenhower; Nan 13: Hộp cách ly điện thoại 2m; Nan 14: Sức mạnh từ CHƯA). Tuyệt đối không tự bịa thêm các Nan thẻ quạt khác.
   - Đối với tình huống khẩn cấp / nguy cơ tự hại: Luôn cung cấp Đường dây nóng bảo vệ trẻ em 111 (miễn phí 24/7) và Tổng đài Ngày Mai 1900 599 930.`;

    // Xây dựng danh sách API Key Gemini dự phòng
    const geminiKeys = [];
    if (activeApiKey && (activeApiKey.startsWith('AIzaSy') || activeApiKey.startsWith('AQ.'))) {
      geminiKeys.push(activeApiKey);
    }
    if (PRIMARY_API_KEY && !geminiKeys.includes(PRIMARY_API_KEY)) geminiKeys.push(PRIMARY_API_KEY);
    if (BACKUP_API_KEY && !geminiKeys.includes(BACKUP_API_KEY)) geminiKeys.push(BACKUP_API_KEY);

    // Xây dựng danh sách các tuyến API để luân chuyển (Round-Robin)
    const pool = [];
    if (GROQ_API_KEY) {
      pool.push({
        type: 'groq',
        label: 'Groq',
        run: () => callOpenAICompatibleApi('Groq', 'https://api.groq.com/openai/v1/chat/completions', GROQ_API_KEY, GROQ_MODELS, dynamicSystemPrompt)
      });
    }
    if (OPENROUTER_API_KEY) {
      pool.push({
        type: 'openrouter',
        label: 'OpenRouter',
        run: () => callOpenAICompatibleApi('OpenRouter', 'https://openrouter.ai/api/v1/chat/completions', OPENROUTER_API_KEY, OPENROUTER_MODELS, dynamicSystemPrompt)
      });
    }
    if (geminiKeys.length > 0) {
      pool.push({
        type: 'gemini',
        label: 'Gemini',
        run: () => callGeminiDirect(geminiKeys, dynamicSystemPrompt)
      });
    }

    // Nếu người dùng tự nhập key Groq/OpenRouter riêng trong Modal, ưu tiên thử key đó trước
    if (activeApiKey && activeApiKey.startsWith('gsk_') && activeApiKey !== GROQ_API_KEY) {
      pool.unshift({
        type: 'groq-custom',
        label: 'Groq (Custom)',
        run: () => callOpenAICompatibleApi('Groq', 'https://api.groq.com/openai/v1/chat/completions', activeApiKey, GROQ_MODELS, dynamicSystemPrompt)
      });
    } else if (activeApiKey && activeApiKey.startsWith('sk-or-') && activeApiKey !== OPENROUTER_API_KEY) {
      pool.unshift({
        type: 'or-custom',
        label: 'OpenRouter (Custom)',
        run: () => callOpenAICompatibleApi('OpenRouter', 'https://openrouter.ai/api/v1/chat/completions', activeApiKey, OPENROUTER_MODELS, dynamicSystemPrompt)
      });
    }

    // Xoay vòng vị trí bắt đầu theo từng lượt nhắn tin (Round-Robin)
    const startIdx = pool.length > 0 ? (providerTurnIndex % pool.length) : 0;
    providerTurnIndex = (providerTurnIndex + 1) % Math.max(pool.length, 1);
    localStorage.setItem('CHAM_PROVIDER_TURN', String(providerTurnIndex));

    const orderedPool = [];
    for (let i = 0; i < pool.length; i++) {
      orderedPool.push(pool[(startIdx + i) % pool.length]);
    }

    let lastError = null;
    for (const provider of orderedPool) {
      const res = await provider.run();
      if (res.success && res.text) {
        conversationHistory.push({
          role: 'model',
          parts: [{ text: res.text }]
        });
        updateAiBadge(true, `${provider.label} (${res.elapsedSec}s)`);
        console.log(`⚡ Phản hồi thành công qua [${provider.label} - ${res.model}] trong ${res.elapsedSec}s`);
        return { success: true, text: res.text };
      }
      lastError = res.error;
      console.warn(`⚠️ Tuyến [${provider.label}] gặp sự cố, tự động luân chuyển sang tuyến kế tiếp...`);
    }

    console.warn('All AI providers failed, falling back to local engine. Last error:', lastError);
    updateAiBadge(false, 'Trí tuệ CHẠM (Nội bộ)');
    return { success: false, error: lastError };
  }

  function updateAiBadge(isConnected, label) {
    if (aiStatusText) aiStatusText.textContent = label;
    if (aiStatusPill) {
      if (isConnected) {
        aiStatusPill.style.color = '#059669';
        aiStatusPill.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        aiStatusPill.style.background = 'rgba(16, 185, 129, 0.1)';
      } else {
        aiStatusPill.style.color = '#D97706';
        aiStatusPill.style.borderColor = 'rgba(245, 158, 11, 0.3)';
        aiStatusPill.style.background = 'rgba(245, 158, 11, 0.1)';
      }
    }
  }

  /* ==========================================================================
     2. GỬI VÀ HIỂN THỊ TIN NHẮN
     ========================================================================== */
  function addMessage(sender, rawContent, metaTag = '', shouldSave = true, customTime = null) {
    const row = document.createElement('div');
    row.className = `message-row ${sender}-row`;

    const now = new Date();
    const timeStr = customTime || `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    if (sender === 'user') {
      row.innerHTML = `
        <div class="msg-avatar"><i class="fa-solid fa-user"></i></div>
        <div class="msg-bubble-wrap">
          <div class="msg-author"><span class="msg-time">${timeStr}</span> Bạn</div>
          <div class="msg-bubble">
            <p>${escapeHtml(rawContent)}</p>
          </div>
        </div>
      `;
    } else {
      // Loại bỏ khoảng trắng thụt lề đầu dòng để tránh marked hiểu nhầm thành khối code <pre><code>
      const cleanContent = rawContent.replace(/^[ \t]+/gm, '');
      let formattedHtml = '';
      if (typeof window.marked !== 'undefined' && typeof window.marked.parse === 'function') {
        formattedHtml = window.marked.parse(cleanContent);
      } else {
        formattedHtml = cleanContent;
      }

      let dynamicActionButtons = '';
      const lower = rawContent.toLowerCase();
      if ((lower.includes('4-7-8') || lower.includes('thở')) && !formattedHtml.includes('openBreathingModal')) {
        dynamicActionButtons += `<button class="msg-action-btn" onclick="openBreathingModal()"><i class="fa-solid fa-wind"></i> Mở bài tập Thở 4-7-8</button> `;
      }
      if ((lower.includes('5 phút') || lower.includes('trì hoãn') || lower.includes('sức ỳ')) && !formattedHtml.includes('openTimerModal')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openTimerModal()"><i class="fa-solid fa-stopwatch"></i> Bật hẹn giờ 5 phút</button> `;
      }
      if ((lower.includes('nan 02') || lower.includes('nan 2') || lower.includes('tự tha thứ')) && !formattedHtml.includes('openFanDetail(2)')) {
        dynamicActionButtons += `<button class="msg-action-btn" onclick="openFanDetail(2)"><i class="fa-solid fa-leaf"></i> Mở Nan 02: Tự tha thứ</button> `;
      }
      if ((lower.includes('nan 04') || lower.includes('nan 4') || lower.includes('tiến bộ 1%')) && !formattedHtml.includes('openFanDetail(4)')) {
        dynamicActionButtons += `<button class="msg-action-btn" onclick="openFanDetail(4)"><i class="fa-solid fa-seedling"></i> Mở Nan 04: Tiến bộ 1%</button> `;
      }
      if ((lower.includes('nan 05') || lower.includes('nan 5') || lower.includes('body scan')) && !formattedHtml.includes('openFanDetail(5)')) {
        dynamicActionButtons += `<button class="msg-action-btn" onclick="openFanDetail(5)"><i class="fa-solid fa-moon"></i> Mở Nan 05: Thư giãn ngủ ngon</button> `;
      }
      if ((lower.includes('nan 09') || lower.includes('nan 9') || lower.includes('đọc đảo ngược')) && !formattedHtml.includes('openFanDetail(9)')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openFanDetail(9)"><i class="fa-solid fa-lightbulb"></i> Mở Nan 09: Đọc đảo ngược</button> `;
      }
      if ((lower.includes('nan 10') || lower.includes('feynman')) && !formattedHtml.includes('openFanDetail(10)')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openFanDetail(10)"><i class="fa-solid fa-chalkboard-user"></i> Mở Nan 10: Feynman</button> `;
      }
      if ((lower.includes('nan 11') || lower.includes('pomodoro') || lower.includes('top 3')) && !formattedHtml.includes('openFanDetail(11)')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openFanDetail(11)"><i class="fa-solid fa-clock"></i> Mở Nan 11: Top 3 & Pomodoro</button> `;
      }
      if ((lower.includes('nan 13') || lower.includes('cách ly 2')) && !formattedHtml.includes('openFanDetail(13)')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openFanDetail(13)"><i class="fa-solid fa-mobile-screen"></i> Mở Nan 13: Cách ly điện thoại</button> `;
      }
      if ((lower.includes('nan 14') || lower.includes('sức mạnh từ')) && !formattedHtml.includes('openFanDetail(14)')) {
        dynamicActionButtons += `<button class="msg-action-btn orange-act" onclick="openFanDetail(14)"><i class="fa-solid fa-brain"></i> Mở Nan 14: Sức mạnh từ CHƯA</button> `;
      }
      if ((lower.includes('nhật ký') || lower.includes('tự trắc ẩn')) && !formattedHtml.includes('openJournalModal')) {
        dynamicActionButtons += `<button class="msg-action-btn" onclick="openJournalModal()"><i class="fa-solid fa-book-bookmark"></i> Mở Sổ Nhật Ký Tự Trắc Ẩn</button> `;
      }
      if ((lower.includes('111') || lower.includes('1900 599 930') || lower.includes('hỗ trợ khẩn cấp') || lower.includes('hotline')) && !formattedHtml.includes('openSosModal')) {
        dynamicActionButtons += `<button class="msg-action-btn" style="background:#FEE2E2; color:#B91C1C; border-color:#FCA5A5;" onclick="openSosModal()"><i class="fa-solid fa-phone-volume"></i> Mở Hotline Khẩn Cấp (111 / 1900 599 930)</button> `;
      }

      if (dynamicActionButtons) {
        formattedHtml += `<div class="msg-actions-row">${dynamicActionButtons}</div>`;
      }

      row.innerHTML = `
        <div class="msg-avatar"><img src="assets/avatar.jpg?v=6" alt="CHẠM" class="bot-avatar-img" width="38" height="38" style="width: 38px; height: 38px; max-width: 38px; max-height: 38px; object-fit: cover; border-radius: 50%; display: block;"></div>
        <div class="msg-bubble-wrap">
          <div class="msg-author">
            CHẠM ${metaTag ? `<span class="mode-tag">${metaTag}</span>` : ''} 
            <span class="msg-time">${timeStr}</span>
          </div>
          <div class="msg-bubble">
            ${formattedHtml}
          </div>
        </div>
      `;
    }

    messageFeed.appendChild(row);
    scrollToBottom();

    // Lưu phiên chat đa nhiệm & đồng bộ Firebase
    if (shouldSave) {
      if (!currentSessionTitle && sender === 'user') {
        const cleanTitle = rawContent.replace(/[\n\r]+/g, ' ').trim();
        currentSessionTitle = cleanTitle.length > 38 ? cleanTitle.substring(0, 38) + '...' : cleanTitle;
      }

      currentSessionMessages.push({
        sender,
        rawContent,
        metaTag: metaTag || '',
        time: timeStr,
        timestamp: Date.now()
      });

      if (window.chamFirebase && typeof window.chamFirebase.saveConversationSession === 'function') {
        window.chamFirebase.saveConversationSession({
          id: currentSessionId,
          title: currentSessionTitle || 'Cuộc trò chuyện mới',
          messages: currentSessionMessages
        });
        refreshHistoryList(false);
      }

      // Đồng bộ dữ liệu trò chuyện lên Máy chủ Google Firebase (ai-cham)
      if (window.chamFirebase && typeof window.chamFirebase.saveChatMessage === 'function') {
        window.chamFirebase.saveChatMessage(sender, rawContent, currentOperatingMode, metaTag);
      }
    }
  }

  async function handleSend() {
    const text = userInput.value.trim();
    if (!text) return;

    // KIỂM TRA MÃ LỆNH QUẢN TRỊ NGẦM: "quanli" HOẶC "quanly"
    const normalizedCmd = text.toLowerCase().trim().replace(/[\s\/\_\-\.\#\:\!]/g, '');
    if (normalizedCmd === 'quanli' || normalizedCmd === 'quanly') {
      userInput.value = '';
      userInput.style.height = 'auto';
      if (welcomeCard) welcomeCard.style.display = 'none';
      unlockAdminMasterMode();
      return;
    }

    addMessage('user', text);
    userInput.value = '';
    userInput.style.height = 'auto';

    if (welcomeCard) welcomeCard.style.display = 'none';

    showTyping(true);

    try {
      const aiResult = await callGeminiApi(text);
      showTyping(false);

      if (aiResult.success) {
        const tag = currentOperatingMode === 'orange' ? 'Gemini AI • Bứt Phá' : 'Gemini AI • Xoa Dịu';
        addMessage('bot', aiResult.text, tag);
      } else {
        const local = window.getLocalFallbackResponse(text, currentOperatingMode);
        if (local.isEmergency) setTimeout(() => openSosModal(), 800);
        updateAppTheme(local.mode);
        addMessage('bot', local.response, local.tag);
      }
    } catch (err) {
      showTyping(false);
      console.error(err);
      const local = window.getLocalFallbackResponse(text, currentOperatingMode);
      if (local.isEmergency) setTimeout(() => openSosModal(), 800);
      updateAppTheme(local.mode);
      addMessage('bot', local.response, local.tag);
    }
  }

  function showTyping(show) {
    if (show) {
      typingIndicator.classList.remove('hidden');
    } else {
      typingIndicator.classList.add('hidden');
    }
    scrollToBottom();
  }

  function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  function escapeHtml(string) {
    const entityMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return String(string).replace(/[&<>"']/g, s => entityMap[s]);
  }

  window.sendQuickMessage = function(text) {
    userInput.value = text;
    handleSend();
  };

  /* ==========================================================================
     3. CHUYỂN ĐỔI CHẾ ĐỘ (THEME & OPERATING MODE)
     ========================================================================== */
  function updateAppTheme(mode) {
    if (currentOperatingMode !== 'auto') {
      mode = currentOperatingMode;
    }

    if (mode === 'orange') {
      currentModeTag.textContent = 'Chế độ 2: Trợ lý Tự điều chỉnh học tập';
      currentModeTag.style.background = 'var(--orange-100)';
      currentModeTag.style.color = 'var(--orange-800)';
    } else {
      currentModeTag.textContent = 'Chế độ 1: Xoa dịu & Tự trắc ẩn';
      currentModeTag.style.background = 'var(--sage-100)';
      currentModeTag.style.color = 'var(--sage-800)';
    }
  }

  function setMode(mode) {
    currentOperatingMode = mode;
    modeAutoBtn.classList.toggle('active', mode === 'auto');
    modeSageBtn.classList.toggle('active', mode === 'sage');
    modeOrangeBtn.classList.toggle('active', mode === 'orange');

    if (mode === 'sage') {
      updateAppTheme('sage');
    } else if (mode === 'orange') {
      updateAppTheme('orange');
    } else {
      currentModeTag.textContent = 'Chế độ Tự động (Lắng nghe & Thấu cảm)';
      currentModeTag.style.background = 'var(--sage-100)';
      currentModeTag.style.color = 'var(--sage-800)';
    }
  }

  modeAutoBtn.addEventListener('click', () => setMode('auto'));
  modeSageBtn.addEventListener('click', () => setMode('sage'));
  modeOrangeBtn.addEventListener('click', () => setMode('orange'));

  // Scenario Chips click
  document.querySelectorAll('.scenario-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const scenarioText = chip.querySelector('span')?.textContent || '';
      if (scenarioText) {
        if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
          window.chamFirebase.logStudentActivity('Chọn tình huống nhanh: ' + scenarioText.slice(0, 45) + '...', 'scenario', scenarioText);
        }
        sendQuickMessage(scenarioText);
      }
    });
  });

  /* ==========================================================================
     QUICK SEARCH LOGIC (TÌM KIẾM NHANH 14 NAN THẺ QUẠT & 25 TÌNH HUỐNG)
     ========================================================================== */
  const quickSearchInput = document.getElementById('quickSearchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchResultsDropdown = document.getElementById('searchResultsDropdown');

  function removeVietnameseTones(str) {
    if (!str) return '';
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }

  function renderSearchResults(query) {
    if (!searchResultsDropdown) return;
    const cleanQuery = removeVietnameseTones(query);

    if (!cleanQuery) {
      searchResultsDropdown.classList.add('hidden');
      searchResultsDropdown.innerHTML = '';
      if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
      return;
    }

    if (clearSearchBtn) clearSearchBtn.classList.remove('hidden');

    const searchDb = window.CHAM_SEARCH_DATABASE || [];
    const matched = searchDb.filter(item => {
      const titleClean = removeVietnameseTones(item.title || '');
      const keywordsClean = removeVietnameseTones(item.keywords || '');
      const snippetClean = removeVietnameseTones(item.snippet || '');
      const tagClean = removeVietnameseTones(item.tag || '');
      return (
        titleClean.includes(cleanQuery) ||
        keywordsClean.includes(cleanQuery) ||
        snippetClean.includes(cleanQuery) ||
        tagClean.includes(cleanQuery)
      );
    });

    if (matched.length === 0) {
      searchResultsDropdown.innerHTML = `
        <div class="search-empty-state">
          <i class="fa-regular fa-face-smile"></i>
          <p>Không tìm thấy nội dung khớp với "<strong>${escapeHtml(query)}</strong>".</p>
          <small>Bạn có thể gõ trực tiếp câu hỏi vào ô chat bên dưới để CHẠM lắng nghe và hỗ trợ nhé!</small>
        </div>
      `;
      searchResultsDropdown.classList.remove('hidden');
      return;
    }

    const fanCards = matched.filter(m => m.type === 'fan');
    const scenarios = matched.filter(m => m.type === 'scenario');

    let html = '';

    if (fanCards.length > 0) {
      html += `
        <div class="search-group-header">
          <i class="fa-solid fa-layer-group" style="color:var(--sage-600);"></i> 14 Nan Thẻ Quạt Bỏ Túi (${fanCards.length})
        </div>
      `;
      fanCards.forEach(f => {
        const isOrange = f.fanId >= 8;
        const iconClass = isOrange ? 'orange' : 'sage';
        const tagClass = isOrange ? 'orange' : 'sage';
        html += `
          <div class="search-result-item" data-type="fan" data-fan-id="${f.fanId}" data-title="${escapeHtml(f.title)}">
            <div class="result-icon ${iconClass}">
              <i class="fa-solid ${isOrange ? 'fa-bolt' : 'fa-leaf'}"></i>
            </div>
            <div class="result-body">
              <div class="result-title-row">
                <span class="result-title">${escapeHtml(f.title)}</span>
                <span class="result-tag ${tagClass}">${f.tag}</span>
              </div>
              <p class="result-snippet">${escapeHtml(f.snippet)}</p>
            </div>
          </div>
        `;
      });
    }

    if (scenarios.length > 0) {
      html += `
        <div class="search-group-header" style="margin-top:6px;">
          <i class="fa-solid fa-lightbulb" style="color:#0284C7;"></i> Tình Huống Can Thiệp Tâm Lý & Tự Học (${scenarios.length})
        </div>
      `;
      scenarios.forEach(s => {
        html += `
          <div class="search-result-item" data-type="scenario" data-scenario-id="${s.id}" data-prompt="${escapeHtml(s.prompt || s.title)}" data-title="${escapeHtml(s.title)}">
            <div class="result-icon blue">
              <i class="fa-solid fa-comments"></i>
            </div>
            <div class="result-body">
              <div class="result-title-row">
                <span class="result-title">${escapeHtml(s.title)}</span>
                <span class="result-tag blue">${s.tag}</span>
              </div>
              <p class="result-snippet">${escapeHtml(s.snippet)}</p>
            </div>
          </div>
        `;
      });
    }

    searchResultsDropdown.innerHTML = html;
    searchResultsDropdown.classList.remove('hidden');

    // Gắn sự kiện click cho từng kết quả
    searchResultsDropdown.querySelectorAll('.search-result-item').forEach(el => {
      el.addEventListener('click', () => {
        const type = el.getAttribute('data-type');
        const title = el.getAttribute('data-title') || '';
        const rawQ = quickSearchInput.value.trim();

        if (type === 'fan') {
          const fid = el.getAttribute('data-fan-id');
          openFanDetail(fid);
          if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
            window.chamFirebase.logStudentActivity(`Xem Nan ${fid}: ${title}`, 'fan_card', `Từ khóa tìm kiếm: "${rawQ}"`);
          }
        } else if (type === 'scenario') {
          const prompt = el.getAttribute('data-prompt');
          sendQuickMessage(prompt);
          if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
            window.chamFirebase.logStudentActivity(`Tra cứu tình huống: ${title}`, 'search', `Từ khóa tìm kiếm: "${rawQ}"`);
          }
        }

        // Đóng dropdown sau khi bấm
        searchResultsDropdown.classList.add('hidden');
        quickSearchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
      });
    });
  }

  if (quickSearchInput) {
    quickSearchInput.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });

    quickSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const rawQ = quickSearchInput.value.trim();
        if (!rawQ) return;

        // Nếu có kết quả đầu tiên, bấm kết quả đó
        const firstItem = searchResultsDropdown?.querySelector('.search-result-item');
        if (firstItem) {
          firstItem.click();
        } else {
          // Nếu không có trong danh mục, gửi câu hỏi vào chat cho AI CHẠM
          sendQuickMessage(rawQ);
          if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
            window.chamFirebase.logStudentActivity(`Tìm kiếm tự do: "${rawQ}"`, 'search', rawQ);
          }
          searchResultsDropdown.classList.add('hidden');
          quickSearchInput.value = '';
          if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
        }
      } else if (e.key === 'Escape') {
        searchResultsDropdown.classList.add('hidden');
      }
    });

    quickSearchInput.addEventListener('focus', () => {
      if (quickSearchInput.value.trim()) {
        renderSearchResults(quickSearchInput.value);
      }
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      if (quickSearchInput) quickSearchInput.value = '';
      if (searchResultsDropdown) searchResultsDropdown.classList.add('hidden');
      clearSearchBtn.classList.add('hidden');
    });
  }

  // Đóng dropdown khi bấm ra ngoài
  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('chatSearchWrap');
    if (wrap && !wrap.contains(e.target)) {
      if (searchResultsDropdown) searchResultsDropdown.classList.add('hidden');
    }
  });

  // Textarea auto resize & enter submit
  userInput.addEventListener('input', () => {
    userInput.style.height = 'auto';
    userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px';
  });

  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  sendBtn.addEventListener('click', handleSend);

  /* ==========================================================================
     4. QUẢN LÝ CÀI ĐẶT API KEY
     ========================================================================== */
  if (openApiKeyModalBtn) {
    openApiKeyModalBtn.addEventListener('click', () => {
      if (apiKeyInput) apiKeyInput.value = activeApiKey;
      apiKeyModal.classList.remove('hidden');
    });
  }

  if (closeApiKeyModal) {
    closeApiKeyModal.addEventListener('click', () => {
      apiKeyModal.classList.add('hidden');
    });
  }

  if (toggleShowKeyBtn && apiKeyInput) {
    toggleShowKeyBtn.addEventListener('click', () => {
      if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        toggleShowKeyBtn.textContent = 'Ẩn Key';
      } else {
        apiKeyInput.type = 'password';
        toggleShowKeyBtn.textContent = 'Hiện Key';
      }
    });
  }

  if (saveApiKeyBtn && apiKeyInput) {
    saveApiKeyBtn.addEventListener('click', () => {
      const newKey = apiKeyInput.value.trim();
      if (newKey) {
        activeApiKey = newKey;
        localStorage.setItem('CHAM_GEMINI_API_KEY', newKey);
        apiKeyModal.classList.add('hidden');
        updateAiBadge(true, 'Gemini AI (Đã lưu Key)');
        alert('Đã cập nhật Gemini API Key thành công!');
      } else {
        alert('Vui lòng không để trống API Key.');
      }
    });
  }

  /* ==========================================================================
     5. SIDEBAR & NAN THẺ QUẠT
     ========================================================================== */
  toggleSidebarBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  closeSidebarBtn.addEventListener('click', () => sidebar.classList.remove('open'));
  document.getElementById('openToolsFromInput').addEventListener('click', () => sidebar.classList.toggle('open'));

  const fanTabs = document.querySelectorAll('.fan-tab');
  const sageCards = document.getElementById('sage-cards');
  const orangeCards = document.getElementById('orange-cards');

  fanTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      fanTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const target = tab.getAttribute('data-target');
      if (target === 'sage-cards') {
        sageCards.classList.remove('hidden');
        orangeCards.classList.add('hidden');
      } else {
        sageCards.classList.add('hidden');
        orangeCards.classList.remove('hidden');
      }
    });
  });

  const modalFanNum = document.getElementById('modalFanNum');
  const modalFanTitle = document.getElementById('modalFanTitle');
  const modalFanBody = document.getElementById('modalFanBody');
  const closeFanModal = document.getElementById('closeFanModal');
  const fanModalPrevBtn = document.getElementById('fanModalPrevBtn');
  const fanModalNextBtn = document.getElementById('fanModalNextBtn');

  window.openFanDetail = function(fanId) {
    currentFanCardIndex = parseInt(fanId);
    const data = window.fanCardsData ? window.fanCardsData[currentFanCardIndex] : null;
    if (!data) return;

    modalFanNum.textContent = data.num;
    modalFanNum.style.background = data.type === 'orange' ? 'var(--orange-100)' : 'var(--sage-100)';
    modalFanNum.style.color = data.type === 'orange' ? 'var(--orange-800)' : 'var(--sage-800)';
    
    modalFanTitle.textContent = data.title;
    modalFanBody.innerHTML = `
      <div style="font-style: italic; color: ${data.type === 'orange' ? 'var(--orange-800)' : 'var(--sage-800)'}; margin-bottom: 14px; font-weight: 600;">
        ${data.quote}
      </div>
      ${data.content}
    `;

    fanDetailModal.classList.remove('hidden');

    // Ghi nhận sự kiện học sinh xem nan thẻ quạt lên LocalStorage & Firebase
    try {
      const fanClicks = JSON.parse(localStorage.getItem('CHAM_FAN_CLICKS') || '{}');
      fanClicks[currentFanCardIndex] = (fanClicks[currentFanCardIndex] || 0) + 1;
      localStorage.setItem('CHAM_FAN_CLICKS', JSON.stringify(fanClicks));
    } catch(e) {}

    if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
      window.chamFirebase.logEvent('view_fan_card', { card_id: currentFanCardIndex, card_title: data.title, type: data.type });
    }
    if (window.chamFirebase && typeof window.chamFirebase.recordUserStat === 'function') {
      window.chamFirebase.recordUserStat('fan_' + currentFanCardIndex);
    }
    if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
      window.chamFirebase.logStudentActivity(`Xem ${data.num}: ${data.title}`, 'fan_card', data.quote);
    }
  };

  document.querySelectorAll('.fan-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-fan');
      openFanDetail(id);
    });
  });

  closeFanModal.addEventListener('click', () => fanDetailModal.classList.add('hidden'));

  fanModalPrevBtn.addEventListener('click', () => {
    openFanDetail(currentFanCardIndex > 1 ? currentFanCardIndex - 1 : 14);
  });

  fanModalNextBtn.addEventListener('click', () => {
    openFanDetail(currentFanCardIndex < 14 ? currentFanCardIndex + 1 : 1);
  });

  /* ==========================================================================
     6. BÀI TẬP THỞ 4-7-8 TƯƠNG TÁC
     ========================================================================== */
  const openBreathingBtn = document.getElementById('openBreathingBtn');
  const closeBreathingModal = document.getElementById('closeBreathingModal');
  const startBreathingBtn = document.getElementById('startBreathingBtn');
  const stopBreathingBtn = document.getElementById('stopBreathingBtn');
  const breathCircle = document.getElementById('breathCircle');
  const breathStateText = document.getElementById('breathStateText');
  const breathCounter = document.getElementById('breathCounter');
  const breathInstructions = document.getElementById('breathInstructions');
  const currentCycleCount = document.getElementById('currentCycleCount');

  let breathInterval = null;
  let isBreathingActive = false;

  window.openBreathingModal = function() {
    breathingModal.classList.remove('hidden');
    resetBreathingUI();
  };

  openBreathingBtn.addEventListener('click', openBreathingModal);
  closeBreathingModal.addEventListener('click', () => {
    stopBreathingExercise();
    breathingModal.classList.add('hidden');
  });

  function resetBreathingUI() {
    breathCircle.className = 'breath-circle';
    breathStateText.textContent = 'SẴN SÀNG';
    breathCounter.textContent = '--';
    breathInstructions.textContent = 'Nhấn nút "Bắt đầu" bên dưới, ngồi thẳng lưng và thả lỏng hai vai bạn nhé.';
    currentCycleCount.textContent = '0';
    startBreathingBtn.disabled = false;
    stopBreathingBtn.disabled = true;
  }

  function startBreathingExercise() {
    if (isBreathingActive) return;
    isBreathingActive = true;
    startBreathingBtn.disabled = true;
    stopBreathingBtn.disabled = false;

    if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
      window.chamFirebase.logEvent('start_breathing_478');
    }

    let cycle = 1;
    const maxCycles = 3;

    function runPhase(name, duration, nextCallback) {
      if (!isBreathingActive) return;

      breathCircle.className = `breath-circle ${name}`;
      let timeLeft = duration;

      if (name === 'inhale') {
        breathStateText.textContent = 'HÍT VÀO';
        breathInstructions.textContent = '🌿 Hít sâu bằng mũi, đưa không khí xuống sâu lồng ngực...';
      } else if (name === 'hold') {
        breathStateText.textContent = 'GIỮ HƠI';
        breathInstructions.textContent = '✨ Giữ yên hơi thở, cảm nhận nhịp tim đang chậm lại...';
      } else if (name === 'exhale') {
        breathStateText.textContent = 'THỞ RA';
        breathInstructions.textContent = '🍃 Thở ra từ từ bằng miệng, buông bỏ mọi căng thẳng...';
      }

      breathCounter.textContent = timeLeft;

      breathInterval = setInterval(() => {
        if (!isBreathingActive) {
          clearInterval(breathInterval);
          return;
        }
        timeLeft--;
        breathCounter.textContent = timeLeft;

        if (timeLeft <= 0) {
          clearInterval(breathInterval);
          nextCallback();
        }
      }, 1000);
    }

    function executeFullCycle() {
      if (!isBreathingActive || cycle > maxCycles) {
        if (cycle > maxCycles) finishBreathingExercise();
        return;
      }

      currentCycleCount.textContent = cycle;

      runPhase('inhale', 4, () => {
        runPhase('hold', 7, () => {
          runPhase('exhale', 8, () => {
            cycle++;
            executeFullCycle();
          });
        });
      });
    }

    executeFullCycle();
  }

  function finishBreathingExercise() {
    isBreathingActive = false;
    breathCircle.className = 'breath-circle';
    breathStateText.textContent = 'HOÀN THÀNH';
    breathCounter.textContent = '✓';
    breathInstructions.textContent = '🎉 Tuyệt vời! Não bộ của bạn đã được hạ nhiệt và nạp đầy oxy trong lành.';
    startBreathingBtn.disabled = false;
    stopBreathingBtn.disabled = true;

    if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
      window.chamFirebase.logEvent('complete_breathing_478', { total_cycles: 3 });
      window.chamFirebase.recordUserStat('breathing');
    }
    if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
      window.chamFirebase.logStudentActivity('Hoàn thành bài tập Thở 4-7-8 (Hạ nhiệt hệ thần kinh)', 'breathing');
    }
  }

  function stopBreathingExercise() {
    isBreathingActive = false;
    if (breathInterval) clearInterval(breathInterval);
    resetBreathingUI();
  }

  startBreathingBtn.addEventListener('click', startBreathingExercise);
  stopBreathingBtn.addEventListener('click', stopBreathingExercise);

  /* ==========================================================================
     7. HẸN GIỜ 5 PHÚT KHỞI ĐỘNG (ZEIGARNIK RULE)
     ========================================================================== */
  const openTimerBtn = document.getElementById('openTimerBtn');
  const closeTimerModal = document.getElementById('closeTimerModal');
  const startTimerBtn = document.getElementById('startTimerBtn');
  const resetTimerBtn = document.getElementById('resetTimerBtn');
  const timerDisplay = document.getElementById('timerDisplay');

  let timerDuration = 5 * 60;
  let timerInterval = null;
  let isTimerRunning = false;

  window.openTimerModal = function() {
    timerModal.classList.remove('hidden');
    if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
      window.chamFirebase.logEvent('open_timer_modal');
    }
  };

  openTimerBtn.addEventListener('click', openTimerModal);
  closeTimerModal.addEventListener('click', () => timerModal.classList.add('hidden'));

  function updateTimerDisplay(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${m}:${s}`;
  }

  startTimerBtn.addEventListener('click', () => {
    if (!isTimerRunning) {
      isTimerRunning = true;
      startTimerBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Tạm dừng';
      startTimerBtn.classList.remove('orange-bg');
      startTimerBtn.style.background = '#64748b';

      if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
        window.chamFirebase.logEvent('start_5min_timer');
      }
      if (window.chamFirebase && typeof window.chamFirebase.recordUserStat === 'function') {
        window.chamFirebase.recordUserStat('timer');
      }
      if (window.chamFirebase && typeof window.chamFirebase.logStudentActivity === 'function') {
        window.chamFirebase.logStudentActivity('Bật hẹn giờ 5 phút học tập (Tự điều chỉnh SRL)', 'timer');
      }

      timerInterval = setInterval(() => {
        if (timerDuration > 0) {
          timerDuration--;
          updateTimerDisplay(timerDuration);
        } else {
          clearInterval(timerInterval);
          isTimerRunning = false;
          startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i> Bắt đầu lại';
          startTimerBtn.classList.add('orange-bg');
          alert('⏰ Đã hết 5 phút khởi động! Não bộ của bạn đã sẵn sàng bứt phá tiếp tục bài học!');
        }
      }, 1000);
    } else {
      isTimerRunning = false;
      clearInterval(timerInterval);
      startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i> Tiếp tục 5 phút';
      startTimerBtn.classList.add('orange-bg');
    }
  });

  resetTimerBtn.addEventListener('click', () => {
    isTimerRunning = false;
    if (timerInterval) clearInterval(timerInterval);
    timerDuration = 5 * 60;
    updateTimerDisplay(timerDuration);
    startTimerBtn.innerHTML = '<i class="fa-solid fa-play"></i> Bắt đầu 5 phút ngay';
    startTimerBtn.classList.add('orange-bg');
  });

  /* ==========================================================================
     8. SƠ CỨU TÂM LÝ KHẨN CẤP (WHO PFA MODAL)
     ========================================================================== */
  const openSosBtn = document.getElementById('openSosBtn');
  const openSosBtnTop = document.getElementById('openSosBtnTop');
  const closeSosModal = document.getElementById('closeSosModal');
  const closeSosActionBtn = document.getElementById('closeSosActionBtn');

  window.openSosModal = function() {
    sosModal.classList.remove('hidden');
    if (window.chamFirebase && typeof window.chamFirebase.logEvent === 'function') {
      window.chamFirebase.logEvent('open_sos_emergency');
    }
  };

  openSosBtn.addEventListener('click', openSosModal);
  openSosBtnTop.addEventListener('click', openSosModal);
  closeSosModal.addEventListener('click', () => sosModal.classList.add('hidden'));
  closeSosActionBtn.addEventListener('click', () => sosModal.classList.add('hidden'));

  /* ==========================================================================
     9. XỬ LÝ ĐĂNG NHẬP (FIREBASE AUTH) & HỒ SƠ HỌC SINH
     ========================================================================== */
  const authModal = document.getElementById('authModal');
  const openAuthModalBtn = document.getElementById('openAuthModalBtn');
  const closeAuthModal = document.getElementById('closeAuthModal');
  const tabSignInBtn = document.getElementById('tabSignInBtn');
  const tabSignUpBtn = document.getElementById('tabSignUpBtn');
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const authAlert = document.getElementById('authAlert');
  const googleSignInBtn = document.getElementById('googleSignInBtn');
  const guestSignInBtn = document.getElementById('guestSignInBtn');
  const userProfileBtn = document.getElementById('userProfileBtn');
  const userDropdownMenu = document.getElementById('userDropdownMenu');
  const logoutBtn = document.getElementById('logoutBtn');
  const loadCloudHistoryBtn = document.getElementById('loadCloudHistoryBtn');

  function showAuthAlert(message, isError = true) {
    if (!authAlert) return;
    authAlert.textContent = message;
    authAlert.className = `auth-alert ${isError ? 'error' : 'success'}`;
    authAlert.classList.remove('hidden');
  }

  function hideAuthAlert() {
    if (authAlert) authAlert.classList.add('hidden');
  }

  if (openAuthModalBtn) {
    openAuthModalBtn.addEventListener('click', () => {
      hideAuthAlert();
      authModal.classList.remove('hidden');
    });
  }

  if (closeAuthModal) {
    closeAuthModal.addEventListener('click', () => {
      authModal.classList.add('hidden');
    });
  }

  // Chuyển tab Đăng nhập / Đăng ký
  if (tabSignInBtn && tabSignUpBtn) {
    tabSignInBtn.addEventListener('click', () => {
      tabSignInBtn.classList.add('active');
      tabSignUpBtn.classList.remove('active');
      signinForm.classList.remove('hidden');
      signupForm.classList.add('hidden');
      hideAuthAlert();
    });

    tabSignUpBtn.addEventListener('click', () => {
      tabSignUpBtn.classList.add('active');
      tabSignInBtn.classList.remove('active');
      signupForm.classList.remove('hidden');
      signinForm.classList.add('hidden');
      hideAuthAlert();
    });
  }

  // Xử lý Đăng nhập Email
  if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('signinEmail').value.trim();
      const password = document.getElementById('signinPassword').value;

      try {
        showAuthAlert('Đang xác thực thông tin...', false);
        await window.chamFirebase.signInWithEmail(email, password);
        showAuthAlert('Đăng nhập thành công! Chào mừng bạn quay trở lại.', false);
        setTimeout(() => {
          authModal.classList.add('hidden');
          signinForm.reset();
        }, 800);
      } catch (err) {
        let msg = 'Đăng nhập không thành công: ' + err.message;
        if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          msg = 'Email hoặc mật khẩu không chính xác. Bạn vui lòng kiểm tra lại.';
        } else if (err.code === 'auth/invalid-email') {
          msg = 'Định dạng email không hợp lệ.';
        }
        showAuthAlert(msg, true);
      }
    });
  }

  // Xử lý Đăng ký Email
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('signupName').value.trim();
      const className = document.getElementById('signupClass').value.trim();
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPassword').value;

      try {
        showAuthAlert('Đang khởi tạo tài khoản học sinh trên đám mây...', false);
        await window.chamFirebase.signUpWithEmail(email, password, name, className);
        showAuthAlert('Tạo tài khoản thành công! Dữ liệu của bạn đã được bảo mật.', false);
        setTimeout(() => {
          authModal.classList.add('hidden');
          signupForm.reset();
        }, 900);
      } catch (err) {
        let msg = 'Đăng ký thất bại: ' + err.message;
        if (err.code === 'auth/email-already-in-use') {
          msg = 'Email này đã được đăng ký. Bạn hãy chuyển sang tab Đăng nhập nhé.';
        } else if (err.code === 'auth/weak-password') {
          msg = 'Mật khẩu cần có ít nhất 6 ký tự để bảo vệ tài khoản.';
        }
        showAuthAlert(msg, true);
      }
    });
  }

  // Đăng nhập nhanh với Google
  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', async () => {
      try {
        await window.chamFirebase.signInWithGoogle();
        authModal.classList.add('hidden');
      } catch (err) {
        showAuthAlert('Đăng nhập Google thất bại hoặc bạn đã hủy cửa sổ đăng nhập.', true);
      }
    });
  }

  // Tâm sự Ẩn danh (Guest)
  if (guestSignInBtn) {
    guestSignInBtn.addEventListener('click', async () => {
      try {
        showAuthAlert('Đang tạo phiên ẩn danh bảo mật cho bạn...', false);
        await window.chamFirebase.signInAnonymously();
        setTimeout(() => {
          authModal.classList.add('hidden');
        }, 600);
      } catch (err) {
        showAuthAlert('Không thể kích hoạt phiên ẩn danh: ' + err.message, true);
      }
    });
  }

  // Dropdown hồ sơ học sinh
  if (userProfileBtn && userDropdownMenu) {
    userProfileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdownMenu.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!userProfileBtn.contains(e.target) && !userDropdownMenu.contains(e.target)) {
        userDropdownMenu.classList.add('hidden');
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await window.chamFirebase.signOutUser();
      userDropdownMenu.classList.add('hidden');
      alert('Bạn đã đăng xuất tài khoản an toàn.');
    });
  }

  // Tải lại lịch sử tin nhắn cá nhân từ Cloud Firestore
  async function loadUserCloudHistory() {
    const messages = await window.chamFirebase.loadUserChatHistory(25);
    if (!messages || messages.length === 0) {
      alert('Tài khoản của bạn chưa có lịch sử cuộc trò chuyện nào được lưu trên đám mây.');
      return;
    }

    if (confirm(`Tìm thấy ${messages.length} tin nhắn trong hồ sơ của bạn. Bạn có muốn tải lại vào khung trò chuyện không?`)) {
      messageFeed.innerHTML = '';
      messages.forEach(msg => {
        addMessage(msg.sender, msg.content, msg.metaTag || '');
      });
      if (welcomeCard) welcomeCard.style.display = 'none';
      if (userDropdownMenu) userDropdownMenu.classList.add('hidden');
    }
  }

  if (loadCloudHistoryBtn) {
    loadCloudHistoryBtn.addEventListener('click', loadUserCloudHistory);
  }

  /* ==========================================================================
     9. QUẢN LÝ LỊCH SỬ CHAT ĐA PHIÊN & ĐỒNG BỘ ĐÁM MÂY (MULTI-SESSION CHAT)
     ========================================================================== */
  async function refreshHistoryList(fetchCloud = true) {
    if (!chatHistoryList) return;

    function renderList(sessions) {
      if (historyCountBadge) {
        historyCountBadge.textContent = sessions ? sessions.length : 0;
      }

      if (!sessions || sessions.length === 0) {
        chatHistoryList.innerHTML = `
          <div class="history-empty-state">
            <i class="fa-regular fa-comments"></i>
            <p>Chưa có cuộc trò chuyện nào.<br>Hãy bắt đầu tâm sự với CHẠM nhé!</p>
          </div>
        `;
        return;
      }

      chatHistoryList.innerHTML = sessions.map(s => {
        const isActive = s.id === currentSessionId ? 'active' : '';
        const msgCount = (s.messages ? s.messages.length : (s.messageCount || 0));
        let displayTime = '';
        if (s.clientUpdatedAt) {
          const d = new Date(s.clientUpdatedAt);
          displayTime = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} - ${d.getDate()}/${d.getMonth()+1}`;
        } else {
          displayTime = 'Gần đây';
        }

        return `
          <div class="chat-history-item ${isActive}" data-id="${escapeHtml(s.id)}">
            <div class="history-item-body">
              <div class="history-item-title" title="${escapeHtml(s.title || 'Cuộc trò chuyện')}">
                <i class="fa-regular fa-message history-icon"></i>
                <span>${escapeHtml(s.title || 'Cuộc trò chuyện mới')}</span>
              </div>
              <div class="history-item-meta">
                <span>${msgCount} tin nhắn</span>
                <span>•</span>
                <span>${displayTime}</span>
              </div>
            </div>
            <button class="history-delete-btn" title="Xóa đoạn chat này" data-id="${escapeHtml(s.id)}">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        `;
      }).join('');

      // Gắn sự kiện chuyển phiên chat khi click
      chatHistoryList.querySelectorAll('.chat-history-item').forEach(item => {
        item.addEventListener('click', (e) => {
          if (e.target.closest('.history-delete-btn')) return;
          const sId = item.getAttribute('data-id');
          if (sId) switchConversation(sId);
        });
      });

      // Gắn sự kiện nút xóa session
      chatHistoryList.querySelectorAll('.history-delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const sId = btn.getAttribute('data-id');
          if (!sId) return;
          if (confirm('Bạn có chắc muốn xóa cuộc trò chuyện này không?')) {
            await deleteConversation(sId);
          }
        });
      });
    }

    // 1. Hiển thị tức thì từ bộ nhớ cục bộ (0ms, không đơ lag)
    let localSessions = [];
    try {
      localSessions = JSON.parse(localStorage.getItem('CHAM_CHAT_SESSIONS') || '[]');
    } catch (e) { localSessions = []; }
    renderList(localSessions);

    // 2. Đồng bộ ngầm không chặn luồng giao diện
    if (fetchCloud && window.chamFirebase && typeof window.chamFirebase.getConversationSessions === 'function') {
      try {
        const cloudSessions = await window.chamFirebase.getConversationSessions();
        if (cloudSessions && JSON.stringify(cloudSessions) !== JSON.stringify(localSessions)) {
          renderList(cloudSessions);
        }
      } catch (err) {
        console.warn('Đồng bộ ngầm Firestore sessions:', err);
      }
    }
  }

  async function switchConversation(sessionId) {
    if (sessionId === currentSessionId && currentSessionMessages.length > 0) {
      if (window.innerWidth <= 768 && sidebar) sidebar.classList.remove('open');
      return;
    }

    let sessions = [];
    try {
      sessions = JSON.parse(localStorage.getItem('CHAM_CHAT_SESSIONS') || '[]');
    } catch (e) {}

    const targetSession = sessions.find(s => s.id === sessionId);
    if (!targetSession) return;

    currentSessionId = targetSession.id;
    currentSessionTitle = targetSession.title || '';
    currentSessionMessages = targetSession.messages || [];
    localStorage.setItem('CHAM_CURRENT_SESSION_ID', currentSessionId);

    // Dọn dẹp khung chat và hiển thị lại các tin nhắn đã lưu
    messageFeed.innerHTML = '';
    conversationHistory = [];

    if (currentSessionMessages.length === 0) {
      if (welcomeCard) welcomeCard.style.display = 'block';
    } else {
      if (welcomeCard) welcomeCard.style.display = 'none';
      currentSessionMessages.forEach(msg => {
        addMessage(msg.sender, msg.rawContent, msg.metaTag || '', false, msg.time);
        if (msg.sender === 'user') {
          conversationHistory.push({ role: 'user', parts: [{ text: msg.rawContent }] });
        } else if (msg.sender === 'bot') {
          conversationHistory.push({ role: 'model', parts: [{ text: msg.rawContent }] });
        }
      });
      if (conversationHistory.length > 12) {
        conversationHistory = conversationHistory.slice(conversationHistory.length - 12);
      }
    }

    refreshHistoryList(false);

    if (window.innerWidth <= 768 && sidebar) {
      sidebar.classList.remove('open');
    }
  }

  function startNewConversation() {
    currentSessionId = 'session_' + Date.now();
    currentSessionTitle = '';
    currentSessionMessages = [];
    conversationHistory = [];
    localStorage.setItem('CHAM_CURRENT_SESSION_ID', currentSessionId);

    messageFeed.innerHTML = '';
    if (welcomeCard) welcomeCard.style.display = 'block';
    if (userInput) {
      userInput.value = '';
      userInput.focus();
    }

    refreshHistoryList(false);

    if (window.innerWidth <= 768 && sidebar) {
      sidebar.classList.remove('open');
    }
  }

  async function deleteConversation(sessionId) {
    if (window.chamFirebase && typeof window.chamFirebase.deleteConversationSession === 'function') {
      await window.chamFirebase.deleteConversationSession(sessionId);
    } else {
      let sessions = JSON.parse(localStorage.getItem('CHAM_CHAT_SESSIONS') || '[]');
      sessions = sessions.filter(s => s.id !== sessionId);
      localStorage.setItem('CHAM_CHAT_SESSIONS', JSON.stringify(sessions));
    }

    if (currentSessionId === sessionId) {
      startNewConversation();
    } else {
      await refreshHistoryList(false);
    }
  }

  async function clearAllConversations() {
    if (confirm('Bạn có chắc muốn xóa toàn bộ lịch sử các cuộc trò chuyện trên thiết bị và đám mây không?')) {
      if (window.chamFirebase && typeof window.chamFirebase.clearAllConversationSessions === 'function') {
        await window.chamFirebase.clearAllConversationSessions();
      } else {
        localStorage.removeItem('CHAM_CHAT_SESSIONS');
      }
      startNewConversation();
    }
  }

  // Chuyển tab Sidebar (14 Nan Thẻ Quạt <-> Lịch Sử Chat)
  if (tabFanDeckBtn && tabChatHistoryBtn && fanDeckView && chatHistoryView) {
    tabFanDeckBtn.addEventListener('click', () => {
      tabFanDeckBtn.classList.add('active');
      tabChatHistoryBtn.classList.remove('active');
      fanDeckView.classList.remove('hidden');
      chatHistoryView.classList.add('hidden');
    });

    tabChatHistoryBtn.addEventListener('click', () => {
      tabChatHistoryBtn.classList.add('active');
      tabFanDeckBtn.classList.remove('active');
      fanDeckView.classList.add('hidden');
      chatHistoryView.classList.remove('hidden');
      refreshHistoryList(true);
    });
  }

  // Các nút bấm tạo phiên chat mới và xóa toàn bộ
  if (startNewChatBtn) {
    startNewChatBtn.addEventListener('click', startNewConversation);
  }
  if (topNewChatBtn) {
    topNewChatBtn.addEventListener('click', startNewConversation);
  }
  if (clearAllHistoryBtn) {
    clearAllHistoryBtn.addEventListener('click', clearAllConversations);
  }

  window.onUserSignedIn = async function(user) {
    console.log('Chào mừng bạn quay lại CHẠM:', user.displayName || user.email);
    await refreshHistoryList(true);
    await refreshJournalUI();
  };

  /* ==========================================================================
     10. SỔ TAY TỰ TRẮC ẨN CÁ NHÂN (SELF-COMPASSION JOURNAL)
     ========================================================================== */
  const journalModal = document.getElementById('journalModal');
  const openJournalBtn = document.getElementById('openJournalBtn');
  const closeJournalModal = document.getElementById('closeJournalModal');
  const newJournalForm = document.getElementById('newJournalForm');
  const journalEntriesList = document.getElementById('journalEntriesList');
  const statJournalCount = document.getElementById('statJournalCount');
  const statBreathCount = document.getElementById('statBreathCount');
  const statTimerCount = document.getElementById('statTimerCount');

  async function refreshJournalUI() {
    const stats = window.chamFirebase.getLocalStats();
    if (statBreathCount) statBreathCount.textContent = stats.breathing;
    if (statTimerCount) statTimerCount.textContent = stats.timer;

    const entries = await window.chamFirebase.getJournalEntries();
    if (statJournalCount) statJournalCount.textContent = entries.length;

    if (!journalEntriesList) return;

    if (entries.length === 0) {
      journalEntriesList.innerHTML = '<div class="empty-journal-hint">Chưa có bài nhật ký nào. Hãy viết bài chia sẻ đầu tiên hôm nay nhé!</div>';
      return;
    }

    journalEntriesList.innerHTML = entries.map(item => `
      <div class="journal-entry-card">
        <div class="journal-entry-date"><i class="fa-regular fa-clock"></i> ${escapeHtml(item.clientDate || 'Gần đây')}</div>
        <p><strong>1. Khó khăn hôm nay:</strong> ${escapeHtml(item.event || '')}</p>
        <p><strong>2. Tính đồng loại:</strong> ${escapeHtml(item.commonHumanity || '')}</p>
        <p><strong>3. Lời nói bao dung với bản thân:</strong> <em>${escapeHtml(item.selfKindness || '')}</em></p>
      </div>
    `).join('');
  }

  window.openJournalModal = function() {
    if (journalModal) {
      if (userDropdownMenu) userDropdownMenu.classList.add('hidden');
      journalModal.classList.remove('hidden');
      refreshJournalUI();
    }
  };

  if (openJournalBtn) {
    openJournalBtn.addEventListener('click', openJournalModal);
  }

  if (closeJournalModal) {
    closeJournalModal.addEventListener('click', () => {
      journalModal.classList.add('hidden');
    });
  }

  if (newJournalForm) {
    newJournalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const eventVal = document.getElementById('journalEvent').value.trim();
      const commonVal = document.getElementById('journalCommonHumanity').value.trim();
      const kindnessVal = document.getElementById('journalSelfKindness').value.trim();

      if (!eventVal || !commonVal || !kindnessVal) return;

      try {
        await window.chamFirebase.saveJournalEntry(eventVal, commonVal, kindnessVal);
        newJournalForm.reset();
        await refreshJournalUI();
        alert('🎉 Đã lưu bài nhật ký tự trắc ẩn của bạn vào cơ sở dữ liệu đám mây an toàn!');
      } catch (err) {
        alert('Lỗi lưu bài nhật ký: ' + err.message);
      }
    });
  }

  // Đóng modal khi bấm ra ngoài nền tối
  [breathingModal, timerModal, fanDetailModal, sosModal, apiKeyModal, authModal, journalModal].forEach(modal => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
        if (modal === breathingModal) stopBreathingExercise();
      }
    });
  });

  /* ==========================================================================
     8. THIẾT LẬP NGẦM QUẢN TRỊ VIÊN (SECRET MASTER CONTROL - "quanli")
     ========================================================================== */
  function unlockAdminMasterMode(silent = false) {
    localStorage.setItem('cham_admin_role', 'true');

    if (!silent) {
      addMessage('bot', `👑 **ĐÃ XÁC THỰC QUYỀN QUẢN TRỊ VIÊN (MASTER CONTROL)**

Chào Thầy/Cô Quản trị viên! Đang tự động chuyển hướng đến Bảng điều khiển Quản trị trong tab mới:
* 📊 Theo dõi thời gian thực dữ liệu học sinh, bài tập thở và đồng hồ học tập.
* 📈 Quản lý học sinh, duyệt bài nhật ký tâm lý và xuất báo cáo dữ liệu.`, 'Quản Trị Viên');

      // Tự động mở trang Admin Dashboard trong tab mới sau 1s
      setTimeout(() => {
        window.open('admin.html', '_blank');
      }, 1000);
    }
  }

  window.lockAdminMode = function() {
    localStorage.removeItem('cham_admin_role');
    alert('🔒 Đã khóa lại chế độ Quản trị viên.');
  };

  // Kiểm tra & Hiển thị Thông báo toàn trường từ Quản trị viên (nếu có)
  const broadcastMsg = localStorage.getItem('cham_school_broadcast');
  const broadcastCard = document.getElementById('schoolBroadcastCard');
  const broadcastText = document.getElementById('schoolBroadcastText');
  const closeBroadcastBannerBtn = document.getElementById('closeBroadcastBannerBtn');

  if (broadcastCard && broadcastText && broadcastMsg) {
    broadcastText.textContent = broadcastMsg;
    broadcastCard.classList.remove('hidden');
  }
  if (closeBroadcastBannerBtn && broadcastCard) {
    closeBroadcastBannerBtn.addEventListener('click', () => {
      broadcastCard.classList.add('hidden');
    });
  }

  // Khởi tạo danh sách lịch sử trò chuyện & khôi phục phiên gần nhất nếu có
  (async () => {
    try {
      await refreshHistoryList(true);
      const sessions = JSON.parse(localStorage.getItem('CHAM_CHAT_SESSIONS') || '[]');
      const existingSession = sessions.find(s => s.id === currentSessionId);
      if (existingSession && existingSession.messages && existingSession.messages.length > 0) {
        currentSessionTitle = existingSession.title || '';
        currentSessionMessages = existingSession.messages;
        if (welcomeCard) welcomeCard.style.display = 'none';
        currentSessionMessages.forEach(msg => {
          addMessage(msg.sender, msg.rawContent, msg.metaTag || '', false, msg.time);
          if (msg.sender === 'user') {
            conversationHistory.push({ role: 'user', parts: [{ text: msg.rawContent }] });
          } else if (msg.sender === 'bot') {
            conversationHistory.push({ role: 'model', parts: [{ text: msg.rawContent }] });
          }
        });
        if (conversationHistory.length > 12) {
          conversationHistory = conversationHistory.slice(conversationHistory.length - 12);
        }
      }
    } catch (e) {
      console.warn('Lỗi khởi tạo phiên chat ban đầu:', e);
    }
  })();
});
