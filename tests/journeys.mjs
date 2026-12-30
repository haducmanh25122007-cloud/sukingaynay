import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import jsonServer from 'json-server';
import { start, base } from './harness.mjs';

// Mỗi hành trình bắt đầu trong một hồ sơ trống. Máy chủ thử chỉ ghi vào bộ nhớ.
const seed = JSON.parse(readFileSync('db.json', 'utf8'));
const { context, close } = await start();
const errors = [];
let passed = 0;
async function journey(title, role, test, width = 1440) {
  const ctx = await context({ viewport: { width, height: width > 768 ? 960 : 844 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(13000);
  page.on('pageerror', e => errors.push(title + ' · ' + e.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(title + ' · ' + msg.text());
  });
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
  });
  const open = async route => {
    await page.goto(
      base + (route === 'index' ? 'index.html' : 'pages/' + route.replace(/^([^?]+)/, '$1.html'))
    );
    await page.waitForSelector('main h1');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    assert.doesNotMatch(await page.innerText('h1'), /Không mở được trang/);
  };
  const login = async name => {
    await open('login');
    await page.click('[data-role="' + name + '"]');
    await page.waitForSelector(name === 'visitor' ? '.preview-list' : '.kpi');
  };
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('skn.data.v1')));
  const capture = async name => {
    if (process.env.MOCKUPS !== '1') return;
    await page.evaluate(async () => {
      await Promise.all([...document.querySelectorAll('dialog[open] img')].map(img => img.decode()));
      await document.fonts.ready;
    });
    await page.screenshot({
      path: 'design/mockups/' + name + '-' + width + '-light.jpg',
      quality: 91,
      animations: 'disabled'
    });
  };
  const saveForm = async () => {
    await page.click('dialog[open] .record-form button[type=submit]');
    await page.waitForSelector('dialog[open]', { state: 'detached' });
  };
  try {
    if (role) await login(role);
    await test(page, { open, login, data, saveForm, capture });
    assert.deepEqual(errors, []);
    console.log('✓', title);
    passed++;
  } finally {
    await ctx.close();
  }
}

try {
  await journey(
    'Khách, điều hướng di động, gallery và câu mẫu',
    '',
    async (p, { open, login }) => {
      await open('index');
      await p.click('[data-hero="1"]');
      await p.waitForSelector('#hero-image[data-event="e12"]:not([aria-busy])');
      assert.equal(await p.innerText('#slide-index'), '02');
      await p.focus('#nav-toggle');
      await p.keyboard.press('Enter');
      assert.equal(await p.locator('#site-nav a:focus-visible').count(), 1);
      assert.equal(await p.getAttribute('#nav-toggle', 'aria-expanded'), 'true');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('#nav-toggle:focus-visible').count(), 1);
      await p.click('#theme');
      await login('visitor');
      assert.equal(await p.getAttribute('html', 'data-theme'), 'dark');
      await p.click('[data-period=p3]');
      await p.click('[data-event=e16]');
      assert.match(await p.innerText('.preview-detail h2'), /Điện Biên Phủ/);
      while (await p.locator('[data-more]').count()) await p.click('[data-more]');
      assert.equal(await p.locator('[data-photo]').count(), 20);
      await p
        .locator('[data-photo]')
        .filter({ has: p.locator('img[src$="van-mieu.jpg"]') })
        .click();
      assert.match(await p.innerText('dialog'), /1076/);
      assert.equal((await p.locator('dialog').boundingBox()).width, 390);
      await p.click('[data-size]');
      assert.ok(await p.locator('.photo-stage').evaluate(el => el.scrollWidth > el.clientWidth));
      await p.click('[data-size]');
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('Escape');
      await p.click('[data-sample="0"]');
      assert.ok((await p.innerText('#sample p')).length > 15);
      await open('student-timeline?event=e16');
      await p.waitForURL('**/login.html?next=*');
      await p.click('[data-role=student]');
      await p.waitForSelector('[data-milestone=e16][aria-pressed=true]');
    },
    390
  );

  await journey(
    'Đăng ký, hồ sơ, thông báo và đặt lại mật khẩu mẫu',
    '',
    async (p, { open, data }) => {
      const email = 'kiem-thu@sukiso.example';
      await open('register');
      await p.fill('#name', 'Bạn đọc thử nghiệm');
      await p.fill('#email', email);
      await p.fill('#password', 'SachMau-01');
      await p.fill('#confirm', 'SaiKhac-02');
      await p.click('main button[type=submit]');
      await p.waitForSelector('.error-text:not(:empty)');
      assert.equal((await data()).users.length, seed.users.length);
      await p.fill('#confirm', 'SachMau-01');
      await p.click('main button[type=submit]');
      await p.waitForSelector('.kpi');
      await open('profile');
      await p.fill('#name', 'Người học lớp 12');
      await p.click('main button[type=submit]');
      await p.waitForFunction(
        () => JSON.parse(localStorage.getItem('skn.data.v1')).users.at(-1).name === 'Người học lớp 12'
      );
      await open('notifications');
      await p.click('#read-all');
      await p.waitForFunction(
        () => JSON.parse(localStorage.getItem('skn.data.v1')).users.at(-1).readIds.length > 0
      );
      await p.click('#account-menu');
      await p.click('#logout');
      await p.waitForSelector('#slide-index');
      await open('forgot-password');
      await p.fill('#email', email);
      await p.click('main button[type=submit]');
      await p.fill('#code', await p.innerText('dialog .notice strong'));
      await p.fill('#replacement', 'SachMau-02');
      await p.click('dialog button[type=submit]');
      await p.waitForSelector('[data-role=student]');
      await p.fill('#email', email);
      await p.fill('#password', 'SachMau-02');
      await p.click('main button[type=submit]');
      await p.waitForSelector('.kpi');
      assert.equal((await data()).users.length, seed.users.length + 1);
    },
    768
  );

  await journey(
    'Bộ lọc ba bộ sách, ảnh, AI-1 và tiến độ',
    'student',
    async (p, { open, data, capture }) => {
      await open('student-timeline?event=e16');
      await p.click('[data-direction=vertical]');
      await p.click('[data-zoom="1"]');
      assert.equal(await p.innerText('#scale'), '125%');
      await p.waitForFunction(() => {
        const rail = document.querySelector('#rail');
        const node = rail.querySelector('[aria-pressed=true]');
        return (
          Math.abs(node.offsetTop - rail.scrollTop + (node.offsetHeight - rail.clientHeight) / 2) < 2
        );
      });
      await p.fill('#query', 'dien bien phu');
      for (const book of ['KNTT', 'CTST', 'CD']) {
        await p.selectOption('#book', book);
        assert.equal(await p.locator('#event-detail aside .list-item').count(), 1);
        assert.ok(await p.locator('[data-milestone=e16]').count());
      }
      await p.click('#clear-filters');
      await p.click('#enlarge');
      await capture('gallery');
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('Escape');
      await p.click('#summary');
      await p.selectOption('#ai-state', 'error');
      await p.click('#ai-input button[type=submit]');
      await p.click('[data-retry-ai]');
      await p.click('#ai-review button[type=submit]');
      await p.waitForSelector('#saved-note:not([hidden])');
      const initial = (await data()).users[0].learned.length;
      await p.click('#learn');
      await p.waitForFunction(
        n => JSON.parse(localStorage.getItem('skn.data.v1')).users[0].learned.length !== n,
        initial
      );
    }
  );

  await journey('Sơ đồ, truy vết từng bước, phóng to và duyệt AI-2', 'student', async (p, { open }) => {
    await open('student-causality');
    await p.click('[data-node=e17]');
    assert.equal(await p.getAttribute('[data-node=e17]', 'aria-pressed'), 'true');
    await p.selectOption('#scope', 'all');
    await p.click('#step');
    await p.click('[data-next]');
    await p.click('[data-stop]');
    await p.click('[data-graph-zoom="1"]');
    assert.equal(await p.innerText('.graph-tools output'), '125%');
    await p.click('#trace');
    await p.selectOption('#ai-state', 'uncertain');
    await p.click('#ai-input button[type=submit]');
    assert.ok(await p.isDisabled('#ai-review button[type=submit]'));
    await p.click('[data-edit-ai]');
    await p.fill('#ai-text', 'Đã đối chiếu lại quan hệ giữa hai mốc.');
    await p.click('#ai-review button[type=submit]');
    await p.waitForSelector('#insight .notice');
  });

  await journey(
    'Thi đủ 28 câu qua giao diện, nộp tự động, luyện và ôn sai',
    'student',
    async (p, { open, data, capture }) => {
      await open('student-quiz');
      await p.click('#begin');
      await p.click('#flag');
      const exam = seed.quizQuestions.filter(q => q.examCode === '0801');
      for (const [i, q] of exam.entries()) {
        if (i) await p.click('[data-idx="' + i + '"]');
        if (i === 24) {
          await p.evaluate(() => window.scrollTo(0, 0));
          await capture('quiz-part-ii');
        }
        if (q.type === 'mcq') await p.check('#question input[value="' + q.answer + '"]');
        else
          for (const [j, a] of q.answer.entries())
            await p.check('[data-answer="' + j + '"][value="' + Number(a) + '"]');
        if (i === 0) {
          await p.reload();
          await p.waitForSelector('.flagged.answered');
        }
      }
      assert.equal(await p.locator('.question-grid .answered').count(), 28);
      await p.click('aside [data-finish]');
      await p.click('#yes');
      await p.waitForSelector('.review-row');
      assert.match(await p.innerText('h1'), /10\/10/);
      await capture('quiz-result');
      assert.equal((await data()).quizResults.length, seed.quizResults.length + 1);
      await p.click('[data-tab=exam]');
      await p.click('#begin');
      await p.waitForSelector('#timer');
      await p.click('#pause');
      await p.waitForSelector('#resume');
      await p.waitForSelector('#timer');
      // Chỉ rút ngắn đồng hồ của lượt thứ hai để thử nộp khi hết giờ.
      await p.evaluate(() => {
        const key = 'skn.attempt.u1',
          attempt = JSON.parse(localStorage.getItem(key));
        attempt.end = Date.now() + 2200;
        localStorage.setItem(key, JSON.stringify(attempt));
      });
      await p.reload();
      await p.waitForSelector('.review-row');
      assert.match(await p.innerText('h1'), / 0\/10/);
      await p.click('[data-tab=practice]');
      await p.selectOption('#year', '2025');
      assert.equal(await p.innerText('#match-count'), '28 câu phù hợp');
      await p.selectOption('#year', 'ref');
      assert.equal(await p.innerText('#match-count'), '8 câu phù hợp');
      await p.selectOption('#book', 'CTST');
      await p.selectOption('#type', 'tf');
      await p.click('#practice');
      for (let i = 0; i < 4; i++) await p.check('[data-answer="' + i + '"][value="1"]');
      const expected = seed.quizQuestions.find(q => q.examCode === 'Tham khảo' && q.type === 'tf');
      await p.click('#question .notice a[href*="student-timeline"]');
      await p.waitForSelector('[data-milestone="' + expected.relatedEventId + '"][aria-pressed=true]');
      await open('student-quiz');
      await p.click('aside [data-finish]');
      await p.click('#yes');
      await p.click('[data-tab=history]');
      await p.click('#review');
      await p.waitForSelector('#numbers');
    }
  );

  await journey(
    'Lưu nháp, nộp, chấm và đọc phản hồi giữa hai vai trò',
    'student',
    async (p, { open, data, login, saveForm, capture }) => {
      await open('student-submission?assignment=a3');
      const essay = 'Chiến thắng Điện Biên Phủ tạo lợi thế cho đoàn Việt Nam tại Genève.';
      await p.fill('#essay', essay);
      await p.reload();
      assert.equal(await p.inputValue('#essay'), essay);
      await p.click('#submission button[type=submit]');
      await p.click('#confirm-submit');
      await p.waitForSelector('#task-body .inset');
      const submission = (await data()).submissions.at(-1);
      assert.equal(submission.text, essay);
      assert.equal(submission.status, 'submitted');
      await login('teacher');
      await open('teacher-assignment?tab=grade');
      await p.click('[data-grade="' + submission.id + '"]');
      await p.fill('#score', '9.25');
      await p.fill('#feedback', 'Đúng bối cảnh. Bổ sung diễn biến hội nghị.');
      await capture('teacher-grade');
      await saveForm();
      await login('student');
      await open('student-submission?assignment=a3');
      assert.match(await p.innerText('#task-body'), /9.25/);
      assert.match(await p.innerText('#task-body'), /Bổ sung diễn biến/);
    },
    390
  );

  await journey(
    'Giáo viên sửa, lưu trữ, khôi phục, dựng trục và chặn chu trình',
    'teacher',
    async (p, { open, data, saveForm }) => {
      await open('teacher-event-manage');
      await p.click('[data-edit=e16]');
      await p.click('#suggest');
      await p.click('#ai-input button[type=submit]');
      await p.click('#ai-review button[type=submit]');
      await p.fill('dialog #title', 'Điện Biên Phủ · thực hành');
      await saveForm();
      await p.click('[data-archive=e16]');
      await saveForm();
      assert.equal((await data()).events.find(e => e.id === 'e16').status, 'archived');
      await p.selectOption('#status', 'archived');
      await p.click('[data-archive=e16]');
      await saveForm();
      assert.equal((await data()).events.find(e => e.id === 'e16').status, 'active');
      await open('teacher-timeline-build');
      await p.click('#new-route');
      await p.fill('#route-title', 'Trục thời gian đối chiếu');
      await p.fill('#route-description', 'Đối chiếu hai mốc lịch sử.');
      for (const id of ['e16', 'e17']) {
        await p.selectOption('#choose-event', id);
        await p.click('#add-event');
      }
      await p.click('[data-move=up][data-index="1"]');
      await p.click('#route-editor button[type=submit]');
      await p.waitForSelector('#snack:not(:empty)');
      assert.deepEqual((await data()).timelines.at(-1).eventIds, ['e17', 'e16']);
      await open('teacher-causality-build');
      await p.click('#new-link');
      await p.selectOption('#fromEventId', 'e17');
      await p.selectOption('#toEventId', 'e16');
      assert.match(await p.innerText('#edge-error'), /vòng lặp/);
      await p.selectOption('#fromEventId', 'e11');
      await p.selectOption('#toEventId', 'e19');
      await p.fill('#label', 'Thực hành');
      await p.fill('#explanation', 'Giải thích thử nghiệm để kiểm tra lưu liên kết.');
      await p.click('#edge-submit');
      await p.waitForSelector('#snack:not(:empty)');
      assert.equal((await data()).causalityLinks.length, seed.causalityLinks.length + 1);
    }
  );

  await journey(
    'Giao bài và phê duyệt câu hỏi AI-3',
    'teacher',
    async (p, { open, data, saveForm }) => {
      await open('teacher-assignment?new=1');
      await p.fill('dialog #title', 'Bài tự luận kiểm thử');
      await p.fill('#due', new Date().getFullYear() + 1 + '-12-31');
      await p.fill('#instructions', 'Hãy giải thích các yếu tố dẫn đến thắng lợi.');
      await saveForm();
      assert.equal((await data()).assignments.length, seed.assignments.length + 1);
      await p.click('[data-panel=bank]');
      await p.selectOption('#source-year', '2025');
      assert.equal(await p.locator('#question-bank .bank-item').count(), 28);
      await p.selectOption('#source-year', '');
      await p.click('#generate');
      await p.selectOption('#ai-state', 'error');
      await p.click('#ai-input button[type=submit]');
      await p.click('[data-retry-ai]');
      await p.click('#ai-review button[type=submit]');
      await p.waitForSelector('#approved');
      assert.equal((await data()).quizQuestions.length, seed.quizQuestions.length);
      await p.check('#approved');
      await saveForm();
      const bank = (await data()).quizQuestions;
      assert.equal(bank.length, seed.quizQuestions.length + 1);
      assert.equal(bank.at(-1).examCode, 'GV');
    }
  );

  await journey(
    'Ba AI với lỗi, thử lại, chưa chắc chắn, thủ công và từ chối',
    '',
    async (p, { open, login, data }) => {
      for (const [role, route, trigger] of [
        ['student', 'student-timeline', '#summary'],
        ['student', 'student-causality', '#trace'],
        ['teacher', 'teacher-assignment?tab=bank', '#generate']
      ]) {
        await login(role);
        await open(route);
        const before = await data();
        for (const mode of ['error', 'uncertain', 'manual', 'ok']) {
          await p.click(trigger);
          if (mode === 'manual') {
            await p.click('#ai-input [data-manual]');
            await p.fill('#ai-text', 'Ghi chú thủ công đã kiểm tra.');
          } else {
            await p.selectOption('#ai-state', mode);
            await p.click('#ai-input button[type=submit]');
            if (mode === 'error') await p.click('[data-retry-ai]');
            await p.waitForSelector('#ai-text');
            if (mode === 'uncertain') {
              assert.ok(await p.isDisabled('#ai-review button[type=submit]'));
              await p.click('[data-edit-ai]');
              await p.fill('#ai-text', 'Đã kiểm tra tư liệu và đối chiếu với bài học.');
              assert.ok(await p.isEnabled('#ai-review button[type=submit]'));
            }
          }
          await p.click('#ai-review [data-close]');
          await p.waitForSelector('dialog[open]', { state: 'detached' });
        }
        assert.deepEqual(await data(), before);
      }
    }
  );

  await journey(
    'Tài khoản, cấu hình sách, 403, trạng thái dữ liệu và khôi phục',
    'admin',
    async (p, { open, data, login, saveForm }) => {
      await open('admin-user-management');
      await p.click('[data-create]');
      await p.fill('#name', 'Người dùng thử');
      await p.fill('#email', 'test-admin@sukiso.example');
      await p.fill('#newPassword', 'MatKhauMau-1');
      await p.fill('#className', '12A1');
      await saveForm();
      const id = (await data()).users.at(-1).id;
      await p.click('[data-edit="' + id + '"]');
      await p.selectOption('#role', 'teacher');
      await p.fill('#className', '12A2');
      await saveForm();
      assert.equal((await data()).users.at(-1).role, 'teacher');
      await p.click('[data-toggle-user="' + id + '"]');
      await saveForm();
      await p.selectOption('#status', 'archived');
      await p.click('[data-toggle-user="' + id + '"]');
      await saveForm();
      assert.equal((await data()).users.at(-1).status, 'active');
      await open('admin-config');
      await p.click('[data-period-edit=p1]');
      await p.fill('#short', 'Chủ đề mới');
      await saveForm();
      await p.click('[data-panel=books]');
      await p.uncheck('#p1-CD');
      await p.click('#book-setup button[type=submit]');
      await p.waitForFunction(
        () => JSON.parse(localStorage.getItem('skn.data.v1')).periods[0].books.length === 2
      );
      await login('student');
      await open('student-timeline');
      await p.selectOption('#book', 'CD');
      await p.selectOption('#period', 'p1');
      assert.equal(await p.locator('.milestone').count(), 0);
      await open('settings');
      await p.selectOption('#book-choice', 'CD');
      await p.click('main button[type=submit]');
      await open('student-timeline?event=e01');
      await p.waitForSelector('[data-milestone=e01][aria-pressed=true]');
      await open('admin-dashboard');
      await p.waitForURL('**/403.html*');
      await login('admin');
      for (const scenario of ['loading', 'empty', 'error']) {
        await open('admin-config?tab=api');
        await p.selectOption('#scenario', scenario);
        await p.click('#simulation-form button[type=submit]');
        if (scenario !== 'loading') await p.click('#retry');
        await p.waitForSelector('.kpi');
      }
      await open('admin-config?tab=api');
      await p.click('#restore');
      await p.click('#reset-yes');
      await p.waitForSelector('[data-role=admin]');
      assert.deepEqual(await data(), seed);
    }
  );

  await journey(
    'JSON Server trong bộ nhớ, PUT và chuyển sang dữ liệu cục bộ',
    'admin',
    async (p, { open, saveForm }) => {
      const api = jsonServer.create();
      api.use(jsonServer.defaults({ logger: false }));
      api.use(jsonServer.router(structuredClone(seed)));
      const server = await new Promise(resolve => {
        const s = api.listen(0, '127.0.0.1', () => resolve(s));
      });
      try {
        const endpoint = 'http://127.0.0.1:' + server.address().port;
        await open('admin-config?tab=api');
        await p.fill('#endpoint', endpoint);
        await p.click('#api-form button[type=submit]');
        await p.waitForSelector('#api-form .tag.good');
        await open('admin-user-management');
        await p.click('[data-edit=u4]');
        await p.fill('#name', 'Lớp kiểm thử');
        await saveForm();
        assert.equal((await (await fetch(endpoint + '/users/u4')).json()).name, 'Lớp kiểm thử');
        await p.route(endpoint + '/**', r =>
          r.fulfill({
            status: 200,
            contentType: 'application/json',
            headers: { 'Access-Control-Allow-Origin': '*' },
            body: '{}'
          })
        );
        await open('admin-config?tab=api');
        await p.waitForSelector('#api-form .tag.warn');
        assert.equal(await p.innerText('#api-form .tag'), 'Dữ liệu dự phòng');
      } finally {
        server.closeAllConnections();
        server.close();
      }
    }
  );
  console.log(passed, 'hành trình đã qua, không có lỗi Console hoặc HTTP.');
} finally {
  await close();
}
