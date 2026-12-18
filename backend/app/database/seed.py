from sqlalchemy.orm import Session
from app.models import (
    CertificationScheme,
    Document,
    Laboratory,
    Product,
    Standard,
    StandardClause,
)


def seed_initial_sample_data(db: Session) -> None:
    """
    Populate clearly labelled sample/demo records if tables are empty.

    IMPORTANT: These records are placeholder demonstration entries only and are
    explicitly flagged as 'sample_demo'. Do not represent them as verified BIS data.
    """
    if db.query(Standard).count() > 0:
        return

    schemes = [
        CertificationScheme(
            scheme_code="DEMO-ISI-SCHEME",
            name="Product Certification Overview (Sample Placeholder)",
            description=(
                "Sample placeholder entry representing product conformity certification workflows. "
                "Refer to official BIS Manakonline portal for authoritative scheme rules."
            ),
            target_audience="Manufacturers & MSMEs",
            official_url="https://www.manakonline.in/",
            is_sample=True,
        ),
        CertificationScheme(
            scheme_code="DEMO-CRS-SCHEME",
            name="Electronics Registration Overview (Sample Placeholder)",
            description=(
                "Sample placeholder entry representing registration-based conformity workflows. "
                "Verify applicability directly on the official BIS CRS portal."
            ),
            target_audience="Electronics Manufacturers & Importers",
            official_url="https://www.crsbis.in/BIS/",
            is_sample=True,
        ),
        CertificationScheme(
            scheme_code="DEMO-HALLMARK-SCHEME",
            name="Hallmarking Overview (Sample Placeholder)",
            description=(
                "Sample placeholder entry representing precious metal hallmarking guidance. "
                "Verify official rules and HUID checks via BIS official channels."
            ),
            target_audience="Jewellers & Consumers",
            official_url="https://www.bis.gov.in/",
            is_sample=True,
        ),
    ]
    db.add_all(schemes)
    db.flush()

    standards = [
        Standard(
            standard_number="DEMO-STD-001",
            title="[SAMPLE] Electrical Appliances Safety Requirements Placeholder",
            category="Electrical & Electronics",
            description=(
                "Sample placeholder record demonstrating standard metadata display. "
                "Replace with verified BIS catalog records during knowledge base ingestion."
            ),
            edition="Sample Edition",
            publication_date="N/A (Demo)",
            amendment_info="Pending official ingestion",
            status="sample_demo",
            verification_status="unverified_sample",
            official_url="https://standardsbis.bsbedge.com/",
            scheme_id=schemes[1].id,
        ),
        Standard(
            standard_number="DEMO-STD-002",
            title="[SAMPLE] Construction & Cement Quality Specification Placeholder",
            category="Civil & Construction",
            description=(
                "Sample placeholder record demonstrating filtering by product category. "
                "Consult official BIS Standards Portal for authentic standard numbers and clauses."
            ),
            edition="Sample Edition",
            publication_date="N/A (Demo)",
            amendment_info="Pending official ingestion",
            status="sample_demo",
            verification_status="unverified_sample",
            official_url="https://standardsbis.bsbedge.com/",
            scheme_id=schemes[0].id,
        ),
        Standard(
            standard_number="DEMO-STD-003",
            title="[SAMPLE] Packaged Consumer Goods & Labelling Placeholder",
            category="Consumer Products",
            description=(
                "Sample placeholder record illustrating consumer-oriented standard lookup. "
                "Always verify exact Indian Standard numbers on bis.gov.in."
            ),
            edition="Sample Edition",
            publication_date="N/A (Demo)",
            amendment_info="Pending official ingestion",
            status="sample_demo",
            verification_status="unverified_sample",
            official_url="https://www.bis.gov.in/",
            scheme_id=schemes[0].id,
        ),
        Standard(
            standard_number="DEMO-STD-004",
            title="[SAMPLE] Precious Metal Assaying & Hallmarking Placeholder",
            category="Jewellery & Hallmarking",
            description=(
                "Sample placeholder record illustrating hallmarking metadata structure. "
                "Verify authentic hallmarking standards directly via BIS."
            ),
            edition="Sample Edition",
            publication_date="N/A (Demo)",
            amendment_info="Pending official ingestion",
            status="sample_demo",
            verification_status="unverified_sample",
            official_url="https://www.bis.gov.in/",
            scheme_id=schemes[2].id,
        ),
    ]
    db.add_all(standards)
    db.flush()

    clauses = [
        StandardClause(
            standard_id=standards[0].id,
            clause_number="Sample-1",
            clause_title="Scope (Sample Placeholder)",
            content_summary="Placeholder clause summary. Upload verified BIS PDFs in Admin to populate real clause indexes.",
        ),
        StandardClause(
            standard_id=standards[1].id,
            clause_number="Sample-1",
            clause_title="Scope & Sampling (Sample Placeholder)",
            content_summary="Placeholder clause summary awaiting official document ingestion.",
        ),
    ]
    db.add_all(clauses)

    products = [
        Product(
            name="Sample Electrical Adapter",
            category="Electrical & Electronics",
            intended_application="Consumer power supply",
            mandatory_certification_flag=True,
            primary_standard_id=standards[0].id,
            scheme_id=schemes[1].id,
            is_sample=True,
        ),
        Product(
            name="Sample Construction Material",
            category="Civil & Construction",
            intended_application="Structural building application",
            mandatory_certification_flag=True,
            primary_standard_id=standards[1].id,
            scheme_id=schemes[0].id,
            is_sample=True,
        ),
    ]
    db.add_all(products)

    labs = [
        Laboratory(
            name="[SAMPLE] Regional Electrical Testing Lab Placeholder",
            address="Sample Industrial Area, Phase II (Demo Entry)",
            city="Bengaluru",
            state="Karnataka",
            product_category="Electrical & Electronics",
            testing_capabilities="Sample entry — verify NABL/BIS recognition on official BIS Lab portal",
            contact_email="demo-placeholder@example.invalid",
            contact_phone="N/A (Demo)",
            official_source="https://www.bis.gov.in/laboratory-services/bis-recognized-labs/",
            last_verified_date="Sample Entry — Not Verified",
            verification_status="sample_demo",
        ),
        Laboratory(
            name="[SAMPLE] Civil & Mechanical Materials Lab Placeholder",
            address="Sample Sector 18, Institutional Area (Demo Entry)",
            city="New Delhi",
            state="Delhi",
            product_category="Civil & Construction",
            testing_capabilities="Sample entry — verify accredited scope via official BIS directory",
            contact_email="demo-placeholder@example.invalid",
            contact_phone="N/A (Demo)",
            official_source="https://www.bis.gov.in/laboratory-services/bis-recognized-labs/",
            last_verified_date="Sample Entry — Not Verified",
            verification_status="sample_demo",
        ),
        Laboratory(
            name="[SAMPLE] Assaying & Hallmarking Centre Placeholder",
            address="Sample Commercial Complex (Demo Entry)",
            city="Mumbai",
            state="Maharashtra",
            product_category="Jewellery & Hallmarking",
            testing_capabilities="Sample entry — verify recognized Assaying & Hallmarking Centres on BIS portal",
            contact_email="demo-placeholder@example.invalid",
            contact_phone="N/A (Demo)",
            official_source="https://www.bis.gov.in/hallmarking-overview/",
            last_verified_date="Sample Entry — Not Verified",
            verification_status="sample_demo",
        ),
    ]
    db.add_all(labs)

    sample_doc = Document(
        title="[SAMPLE] Foundation Architecture & Knowledge Base Placeholder",
        standard_number="N/A",
        edition="v0.1",
        publication_date="2026-01-01",
        amendment_info="Demo placeholder",
        source_url="https://www.bis.gov.in/",
        file_name="sample-foundation-placeholder.txt",
        file_size_bytes=512,
        mime_type="text/plain",
        ingestion_status="sample_placeholder",
        verification_status="unverified_sample",
    )
    db.add(sample_doc)
    db.commit()
