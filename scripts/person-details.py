import csv, json, re, sys, zipfile, datetime
from collections import defaultdict

PARTICIPANTS, TEAM_JSON, FIXTURE = sys.argv[1], sys.argv[2], sys.argv[3]
REF = datetime.date(2026, 12, 10)
ADRIANA = 'adriana.esteves.00279'
COMP = PARTICIPANTS + '/02_Complementary_Datasets/'
REFDS = PARTICIPANTS + '/01_Reference_Datasets/'


def rows(path, delimiter=','):
    with open(path, encoding='utf-8-sig', errors='replace', newline='') as handle:
        return list(csv.DictReader(handle, delimiter=delimiter))


def iso_from_br(text):
    text = text.strip()[:10]
    return text[6:10] + '-' + text[3:5] + '-' + text[0:2] if text else None


def br(iso):
    return iso[8:10] + '/' + iso[5:7] + '/' + iso[0:4]


def by_email(table, key='EmployeeEmail'):
    out = defaultdict(list)
    for row in table:
        out[row[key].split('@')[0]].append(row)
    return out


def hr_teams():
    sheet = zipfile.ZipFile(REFDS + 'KLx360_Employee_ 18 Nov 2026 15_15.xlsx').read('xl/worksheets/sheet1.xml').decode()
    body = re.findall(r'<x:row [^>]*>(.*?)</x:row>', sheet, re.S)
    teams = {}
    for raw in body[1:]:
        cells = {}
        for m in re.finditer(r'<x:c r="([A-Z]+)\d+"[^>]*?(?:/>|>(.*?)</x:c>)', raw, re.S):
            parts = re.findall(r'<x:t[^>]*>(.*?)</x:t>|<x:v>(.*?)</x:v>', m.group(2) or '', re.S)
            cells[m.group(1)] = ''.join(a or b for a, b in parts)
        email = cells.get('L', '')
        if email and cells.get('I'):
            teams[email.split('@')[0]] = cells['I']
    return teams


catalogue = {r['CourseID']: r for r in rows(COMP + 'Training_Catalogue.csv')}
mapping = rows(COMP + 'PIFOR_Course_Mapping.csv')
code_to_course = {r['PIFORCode']: r for r in mapping}
assignments = by_email(rows(COMP + 'Training_Assignments.csv'))
certifications = by_email(rows(COMP + 'Certifications.csv'))
requests = by_email(rows(COMP + 'Training_Requests.csv'))
access = by_email(rows(COMP + 'Platform_Access.csv'))
approvals = defaultdict(list)
for row in rows(COMP + 'Training_Approvals.csv'):
    approvals[row['RequestID']].append(row)
pifor_codes = {r['Email'].split('@')[0]: r['OptionalField4#'].split('|') for r in rows(REFDS + 'generic_KLx_AC_PIFOR_20261106.csv', ';')}
completions = defaultdict(list)
registrations = defaultdict(list)
for r in rows(REFDS + '20261118_Extract_IFCAM - Copia.csv', ';'):
    done = r['Date de la première complétude'].strip()
    registrations[(r['Email address'].split('@')[0], r['Grouping code'])].append((iso_from_br(r['End of registration']), bool(done)))
    if done:
        completions[(r['Email address'].split('@')[0], r['Grouping code'])].append((iso_from_br(done), iso_from_br(r['End of registration'])))
teams = hr_teams()
team_rows = json.load(open(TEAM_JSON))


def hours(course_id):
    value = catalogue[course_id]['DurationHours']
    return round(float(value), 4) if value else None


def oid(course_id):
    return 'o' + str(int(course_id[1:])).zfill(2)


def state_of(days, course_id):
    short = hours(course_id) is None or hours(course_id) <= 20
    return 'At Risk' if short and days <= 15 else 'Compliant'


def obligations_for(person, team):
    overdue = {c[0]: c for c in team['courses']}
    assigned = {a['CourseID']: a for a in assignments[person] if a['Type'] == 'Mandatory'}
    out, entry = [], None
    for course_id, _hrs, due, origin in team['courses']:
        cat = catalogue[course_id]
        item = dict(id=oid(course_id), courseId=course_id, title=cat['Title'], kind='PIFOR', provider=cat['Provider'], durationHours=hours(course_id), dueDate=due, completedOn=None, daysUntilDue=None, state='Non-Compliant')
        if origin == 'entry+30':
            entry = entry or (datetime.date.fromisoformat(due) - datetime.timedelta(days=30)).isoformat()
            item.update(deadlineOrigin='Entry date + 30 days', explanation=f'Entry date {br(entry)} + 30 days. No IFCAM registration end exists for this course.', source=f'HR file, entry date of {NAME} · PIFOR_Course_Mapping.csv, initial deadline 30 days')
        elif origin == 'assignment':
            a = assigned[course_id]
            item.update(kind='Mandatory', deadlineOrigin='Assignment target date', explanation=f"Mandatory assignment {a['AssignmentID']}, assigned {br(a['AssignedDate'])} with target date {br(a['TargetDate'])}. Not completed on {br(REF.isoformat())}.", source=f"Training_Assignments.csv, {a['AssignmentID']}")
        else:
            item.update(deadlineOrigin='IFCAM registration end', explanation=f'IFCAM registration ended on {br(due)}. No first completion exists in the IFCAM extract.', source=f"IFCAM extract, {cat['Title']}")
        out.append(item)
    upcoming = []
    for a in assigned.values():
        if a['CourseID'] not in overdue and a['TargetDate'] > REF.isoformat():
            upcoming.append((a['TargetDate'], a['CourseID'], a))
    for code in pifor_codes.get(person, []):
        m = code_to_course.get(code)
        if not m or m['CourseID'] in overdue:
            continue
        pending = sorted(end for end, finished in registrations.get((person, m['ProviderContentID']), []) if end and not finished and end > REF.isoformat())
        if pending and not completions.get((person, m['ProviderContentID'])):
            upcoming.append((pending[0], m['CourseID'], None))
    if not upcoming and team['nxt'] and not out:
        for code in pifor_codes.get(person, []):
            m = code_to_course.get(code)
            if m:
                upcoming.append((team['nxt'], m['CourseID'], 'entry'))
        entry = (datetime.date.fromisoformat(team['nxt']) - datetime.timedelta(days=30)).isoformat()
    for due, course_id, a in sorted(upcoming, key=lambda u: (u[0], u[1])):
        cat = catalogue[course_id]
        days = (datetime.date.fromisoformat(due) - REF).days
        st = state_of(days, course_id)
        item = dict(id=oid(course_id), courseId=course_id, title=cat['Title'], kind='Mandatory' if isinstance(a, dict) else 'PIFOR', provider=cat['Provider'], durationHours=hours(course_id), dueDate=due, completedOn=None, daysUntilDue=days, deadlineOrigin='Assignment target date' if isinstance(a, dict) else ('Entry date + 30 days' if a == 'entry' else 'IFCAM registration end'), state=st)
        after = (datetime.date.fromisoformat(due) + datetime.timedelta(days=1)).isoformat()
        if a == 'entry':
            item.update(explanation=f'Entry date {br(entry)} + 30 days. It is inside the 15-day warning window, so At Risk until {br(due)} and Non-Compliant from {br(after)}.', source=f'HR file, entry date of {NAME} · PIFOR_Course_Mapping.csv, initial deadline 30 days')
        elif not a:
            item.update(explanation=f'IFCAM registration ends on {br(due)}. Not completed yet, so it is not overdue on {br(REF.isoformat())}.', source=f"IFCAM extract, {cat['Title']}")
        elif st == 'At Risk':
            item.update(explanation=f"Mandatory assignment {a['AssignmentID']}, target date {br(due)}. It is inside the 15-day warning window, so At Risk until {br(due)} and Non-Compliant from {br(after)}.", source=f"Training_Assignments.csv, {a['AssignmentID']} · Warning window for courses under 20 h: 15 days")
        else:
            item.update(explanation=f"Mandatory assignment {a['AssignmentID']}, target date {br(due)}. Outside the 15-day warning window, so Compliant.", source=f"Training_Assignments.csv, {a['AssignmentID']}")
        out.append(item)
    done = []
    for code in pifor_codes.get(person, []):
        m = code_to_course.get(code)
        if not m or m['CourseID'] in overdue:
            continue
        hits = sorted(h for h in completions.get((person, m['ProviderContentID']), []) if h[1] and h[0][:10] <= h[1])
        if not hits:
            continue
        finished, end = hits[0]
        cat = catalogue[m['CourseID']]
        done.append(dict(id=oid(m['CourseID']), courseId=m['CourseID'], title=cat['Title'], kind='PIFOR', provider=cat['Provider'], durationHours=hours(m['CourseID']), dueDate=end, completedOn=finished, daysUntilDue=None, deadlineOrigin='IFCAM registration end', state='Completed', explanation=f'First completion in IFCAM on {br(finished)}, before the registration end {br(end)}.', source=f"IFCAM extract, {cat['Title']}"))
    out += sorted(done, key=lambda d: (d['dueDate'], d['courseId']))
    return out, entry


def plan_for(obligations):
    overdue = [o for o in obligations if o['state'] == 'Non-Compliant']
    ordered = sorted(overdue, key=lambda o: (o['durationHours'] is None, o['durationHours'] or 0))[:4]
    plan, rank = [], 0
    for o in ordered:
        if o['durationHours'] is not None and rank < 3:
            rank += 1
            numbered = rank
        else:
            numbered = None
        plan.append(dict(rank=numbered, courseId=o['courseId'], title=o['title'], provider=o['provider'], dueDate=o['dueDate'], durationHours=o['durationHours']))
    return plan


def certification_rows(person, name):
    out = []
    for c in certifications[person]:
        pending = c['ValidationState'] == 'Pending'
        document = dict(kind='certificate', fileName=f"certificate-{c['CertificationID']}.pdf", title=c['Name'], awardedTo=name, issuer=c['Issuer'], obtained=c['ObtainedDate'], expires=c['ExpirationDate'], reference=c['CertificationID'], evidenceRef=c['EvidenceReference'], validatedBy='Training')
        out.append(dict(id=c['CertificationID'], title=c['Name'], issuer=c['Issuer'], obtained=c['ObtainedDate'], expires=c['ExpirationDate'], roleRelevant=c['RoleRelevant'] == 'True', state='Pending' if pending else 'Approved', stateLabel='Pending validation' if pending else 'Validated', document=document))
    return out


def request_for(person):
    mine = requests[person]
    if not mine:
        return None
    r = mine[0]
    cost = int(float(r['CostEUR']))
    decisions = {a['Role']: a for a in sorted(approvals[r['RequestID']], key=lambda a: int(a['Sequence']))}
    steps, last, blocked = [], r['RequestDate'], False
    for role in ('Manager', 'Training', 'Finance'):
        d = decisions.get(role)
        if d:
            steps.append(dict(role=role, status='done' if d['Decision'] == 'Approved' else 'no', date=d['DecisionDate']))
            last = d['DecisionDate']
            blocked = blocked or d['Decision'] != 'Approved'
        elif blocked or (role == 'Finance' and cost == 0):
            steps.append(dict(role=role, status='skip', date=None))
        elif not any(s['status'] == 'now' for s in steps):
            steps.append(dict(role=role, status='now', date=last))
        else:
            steps.append(dict(role=role, status='locked', date=None))
    rejected = next((s for s in steps if s['status'] == 'no'), None)
    waiting = next((s for s in steps if s['status'] == 'now'), None)
    if rejected:
        state, status = 'Rejected', 'Rejected by ' + rejected['role']
    elif waiting:
        state, status = 'Pending', 'Waiting for ' + waiting['role']
    else:
        state, status = 'Approved', 'Approved'
    return dict(id=r['RequestID'], courseTitle=catalogue[r['CourseID']]['Title'], type='Course', cost=dict(amount=cost, currency=r['Currency']), sent=r['RequestDate'], state=state, status=status, steps=steps)


def access_for(person):
    labels = {'IFCAM': 'IFCAM', 'LinkedIn': 'LinkedIn Learning', 'Pluralsight': 'Pluralsight'}
    have = {a['Provider']: a for a in access[person]}
    out = []
    for key, label in labels.items():
        a = have.get(key)
        state = a['State'] if a and a['State'] in ('Active', 'Inactive') else 'Unknown'
        out.append(dict(platform=label, state=state, renewsOn=(a['RenewalDate'] or None) if a else None))
    return out


previous = json.load(open(FIXTURE))
existing = previous if 'personId' not in previous else {previous['personId']: previous}
records = {}
for team in team_rows:
    person = team['e']
    if person == ADRIANA:
        records[person] = existing[ADRIANA]
        continue
    NAME = ' '.join(w.capitalize() for w in person.split('.') if not w.isdigit() and w != 'int')
    obligations, entry = obligations_for(person, team)
    plan = plan_for(obligations)
    ranked = [p for p in plan if p['rank']]
    soon = [o for o in obligations if o['state'] == 'At Risk']
    linkedin = next((a for a in access_for(person) if a['platform'] == 'LinkedIn Learning'), None)
    records[person] = dict(
        personId=person,
        profile=dict(team=teams.get(person), entryDate=entry, manager='Adriana Ramos'),
        headline=dict(overdue=sum(1 for o in obligations if o['state'] == 'Non-Compliant'), dueSoon=dict(count=len(soon), inDays=min((o['daysUntilDue'] for o in soon), default=0)), shortestThree=len(ranked), shortestThreeHours=round(sum(p['durationHours'] for p in ranked), 4)),
        recoveryPlan=plan,
        obligations=obligations,
        certifications=certification_rows(person, NAME),
        recommendations=[catalogue[a['CourseID']]['Title'] for a in assignments[person] if a['Type'] == 'Recommendation'],
        request=request_for(person),
        platformAccess=access_for(person),
        platformNote=None if linkedin and linkedin['state'] != 'Unknown' else 'No LinkedIn Learning licence record exists for {0}.',
    )
    assert records[person]['headline']['overdue'] == team['n'], person

if ADRIANA in existing:
    pass
json.dump(records, open(FIXTURE, 'w'), indent=2, ensure_ascii=False)
open(FIXTURE, 'a').write('\n')
print(len(records), 'records')
