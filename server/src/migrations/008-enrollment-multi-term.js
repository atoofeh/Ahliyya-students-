/**
 * Allow multiple enrollment records per student and course across terms.
 *
 * Previously `{ student: 1, course: 1 }` carried a blanket unique index,
 * forcing re-enrollment to overwrite any expired enrollment record. Replacing it
 * with a partial unique index covering only live (`active`, `completed`)
 * enrollments lets a student keep their old expired midterm row on the roster
 * when they later redeem another code (e.g. final).
 */
module.exports = {
  name: '008-enrollment-multi-term',
  async up({ dryRun, log }) {
    const Enrollment = require('../models/Enrollment');
    const existing = await Enrollment.collection.indexes();
    log(`  current Enrollment indexes: ${existing.map((i) => i.name).join(', ')}`);
    if (dryRun) return;

    const dropped = await Enrollment.syncIndexes();
    log(`  Enrollment indexes synced${Array.isArray(dropped) && dropped.length ? `, dropped: ${dropped.join(', ')}` : ''}`);
  },
};
