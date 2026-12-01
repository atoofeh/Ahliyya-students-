const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, CREDENTIALS } = require('./helpers/harness');

let app, api, admin, teacher, course, otherCourse, section, fileAsset, otherFile;

before(async () => {
  app = await startApp();
  api = app.api;
  admin = await app.loginAs(CREDENTIALS.admin.username, CREDENTIALS.admin.password, { deviceId: 'dev-admin-att' });
  await app.createUser(admin.token, { name: 'Teacher Att', username: 'teachatt', password: 'Teach@1234', role: 'teacher' }, 'dev-admin-att');
  teacher = await app.loginAs('teachatt', 'Teach@1234', { deviceId: 'dev-teach-att' });

  course = (await api('POST', '/courses', {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { title: 'Physiology', category: 'Med', visibility: 'listed', isPublished: true },
  })).data;
  otherCourse = (await api('POST', '/courses', {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { title: 'Anatomy', category: 'Med', visibility: 'hidden', isPublished: true },
  })).data;
  section = (await api('POST', `/courses/${course._id}/sections`, {
    token: teacher.token, deviceId: teacher.deviceId, body: { title: 'Kidney' },
  })).data;

  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  const uploadTo = async (courseId, name) => {
    const form = new FormData();
    form.append('file', new Blob([pdf], { type: 'application/pdf' }), name);
    const res = await fetch(`${app.baseUrl}/api/v1/files/courses/${courseId}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher.token}`, 'x-device-id': teacher.deviceId },
      body: form,
    });
    assert.equal(res.status, 201);
    return res.json();
  };
  fileAsset = await uploadTo(course._id, 'kidney-summary.pdf');
  otherFile = await uploadTo(otherCourse._id, 'other-summary.pdf');
});

after(async () => { await app.stop(); });

test('cannot publish a pdf/video/quiz/assignment lesson without its attached resource', async () => {
  for (const type of ['pdf', 'document', 'video', 'quiz', 'assignment']) {
    const r = await api('POST', `/courses/${course._id}/lessons`, {
      token: teacher.token, deviceId: teacher.deviceId,
      body: { section: section._id, title: `Empty ${type}`, type },
    });
    assert.equal(r.status, 400, `expected 400 for empty published ${type}, got ${r.status}`);
    assert.equal(r.data.code, 'LESSON_MISSING_ATTACHMENT');
  }
});

test('draft pdf lesson may be saved empty, cannot be published empty, and publishes once file is attached', async () => {
  const draft = await api('POST', `/courses/${course._id}/lessons`, {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { section: section._id, title: 'Kidney summary PDF', type: 'pdf', isPublished: false },
  });
  assert.equal(draft.status, 201, JSON.stringify(draft.data));

  const publishEmpty = await api('PUT', `/courses/${course._id}/lessons/${draft.data._id}`, {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { isPublished: true },
  });
  assert.equal(publishEmpty.status, 400);
  assert.equal(publishEmpty.data.code, 'LESSON_MISSING_ATTACHMENT');

  const wrongCourse = await api('PUT', `/courses/${course._id}/lessons/${draft.data._id}`, {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { fileAsset: otherFile._id, isPublished: true },
  });
  assert.equal(wrongCourse.status, 400);
  assert.equal(wrongCourse.data.code, 'INVALID_LESSON_RESOURCE');

  const attached = await api('PUT', `/courses/${course._id}/lessons/${draft.data._id}`, {
    token: teacher.token, deviceId: teacher.deviceId,
    body: { fileAsset: fileAsset._id, isPublished: true },
  });
  assert.equal(attached.status, 200, JSON.stringify(attached.data));
  assert.equal(String(attached.data.fileAsset), String(fileAsset._id));
  assert.equal(attached.data.isPublished, true);
});
