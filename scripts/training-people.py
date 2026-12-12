import csv, io, json, os, shlex, subprocess, sys

FIXTURE = sys.argv[1]
PSQL = shlex.split(os.environ.get('PSQL', 'psql'))
BASELINE = '00000000-0000-0000-0000-000000000001'
STATES = {
    'NON_COMPLIANT': 'Non-Compliant',
    'AT_RISK': 'At Risk',
    'COMPLIANT': 'Compliant',
    'UNRESOLVED': 'Unresolved',
    'NOT_APPLICABLE': 'Not Applicable',
}
PEOPLE = f"""
select pe.email_key as id,
       hr.record_values::jsonb ->> 'Full Name' as name,
       hr.record_values::jsonb ->> 'Job Title' as job_title,
       case when pr.bu_supported and pr.primary_bu is not null then pr.primary_bu else 'Unknown' end as business_unit,
       pr.category,
       pr.state,
       pr.obligations,
       pr.non_compliant,
       pr.at_risk,
       pr.compliant_count
from compliance.person_result pr
join compliance.scenario s on s.current_run_id = pr.run_id and s.id = '{BASELINE}'
join compliance.person pe on pe.id = pr.person_id
left join compliance.source_record hr on hr.dataset_type = 'HR_EMPLOYEES' and hr.natural_key = pe.email_key
where pr.active
order by pe.email_key
"""
REFERENCE_DATE = f"""
select r.reference_date
from compliance.calculation_run r
join compliance.scenario s on s.current_run_id = r.id and s.id = '{BASELINE}'
"""


def query(sql):
    output = subprocess.run(PSQL + ['-v', 'ON_ERROR_STOP=1', '--csv', '-c', sql], check=True, capture_output=True, text=True).stdout
    return list(csv.DictReader(io.StringIO(output)))


def person(row):
    return {
        'id': row['id'].split('@')[0],
        'name': row['name'] or None,
        'jobTitle': row['job_title'] or None,
        'businessUnit': row['business_unit'],
        'category': row['category'] or None,
        'state': STATES[row['state']],
        'obligations': int(row['obligations']),
        'nonCompliant': int(row['non_compliant']),
        'atRisk': int(row['at_risk']),
        'compliant': int(row['compliant_count']),
    }


fixture = {'referenceDate': query(REFERENCE_DATE)[0]['reference_date'], 'rows': [person(row) for row in query(PEOPLE)]}
with open(FIXTURE, 'w', encoding='utf-8') as handle:
    json.dump(fixture, handle, ensure_ascii=False, separators=(',', ':'))
    handle.write('\n')
print(f"{len(fixture['rows'])} people written to {FIXTURE}")
