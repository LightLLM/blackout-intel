# Disaster recovery

1. **Git:** local repo + remote push on working branch
2. **Tagged release:** `git tag v0.1.0 && git push origin v0.1.0` when stable
3. **ZIP backup:** `git archive -o fieldvault-blackout.zip HEAD`
4. **Demo video:** keep offline copy of narration script + recording
5. **Submission text:** offline copy of Devpost draft in `SUBMISSION_CHECKLIST.md`
6. **Env setup:** Node 24.12+, Chrome 139+, Firebase project steps in README/DEPLOYMENT
7. **Rollback:** redeploy previous `dist/` artifact / prior tag
8. Avoid risky infra changes after submission
