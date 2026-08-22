with open('backend/app/routes/issue_routes.py', 'r', encoding='utf-8') as f:
    code = f.read()

email_logic = """
        # --- Automated Email Alert ---
        if data.get('status') == 'Resolved':
            target_issue = db.issues.find_one({'_id': obj_id})
            if target_issue:
                reporter_id = target_issue.get('userId')
                if reporter_id:
                    user_doc = db.users.find_one({'_id': ObjectId(reporter_id)})
                    if user_doc and user_doc.get('email'):
                        reporter_email = user_doc['email']
                        try:
                            import smtplib, os
                            from email.mime.text import MIMEText
                            smtp_server = os.environ.get('SMTP_SERVER')
                            smtp_port = os.environ.get('SMTP_PORT', 587)
                            smtp_user = os.environ.get('SMTP_USER')
                            smtp_pass = os.environ.get('SMTP_PASS')
                            
                            msg_body = f'''Hello {user_doc.get('name', 'Citizen')},

Great news! The environmental issue you reported ("{target_issue.get('title')}") has been marked as Resolved by the administration.

Admin Note: {resolution_note}

Thank you for contributing to a cleaner community!

- EcoTracker Team'''
                            
                            if smtp_server and smtp_user and smtp_pass:
                                msg = MIMEText(msg_body)
                                msg['Subject'] = 'Your EcoTracker Report has been Resolved!'
                                msg['From'] = smtp_user
                                msg['To'] = reporter_email
                                
                                server = smtplib.SMTP(smtp_server, int(smtp_port))
                                server.starttls()
                                server.login(smtp_user, smtp_pass)
                                server.send_message(msg)
                                server.quit()
                                print(f"Email sent to {reporter_email}")
                            else:
                                print(f"\\n[MOCK EMAIL] To: {reporter_email}\\nSubject: Your EcoTracker Report has been Resolved!\\n\\n{msg_body}\\n")
                        except Exception as email_err:
                            print(f"Failed to send resolution email: {email_err}")
        # -----------------------------
"""

target = "database_update = {'$set': update_fields}\n        db.issues.update_one({'_id': obj_id}, database_update)"

code = code.replace(target, target + '\n' + email_logic)

with open('backend/app/routes/issue_routes.py', 'w', encoding='utf-8') as f:
    f.write(code)
