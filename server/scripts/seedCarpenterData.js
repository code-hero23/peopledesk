const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const SAMPLE_PROJECTS_DATA = [
    // ==========================================
    // 1. STATUS: On process-90% (8 records)
    // ==========================================
    {
        clientName: "Dr. Ashwin Kumar",
        siteName: "Villa 104 Prestige Silver Springs",
        workOrderValue: 650000,
        cookscapeRate: 650000,
        advance: 550000,
        balance: 100000,
        aeName: "Balaji",
        carpenterName: "Suresh Kumar",
        carpenterPhone: "9840123456",
        siteAddress: "ECR, Akkarai, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 90,
        scopeOfWork: "Full luxury villa interior woodwork, master wardrobe, modular kitchen with island counter",
        remarks: "Final shutter alignment and acrylic polish ongoing",
        dailyLog: "Installed Häfele soft-close hinges and drawer slides. Fixed profile handles on kitchen shutters."
    },
    {
        clientName: "Smt. Lakshmi Narayanan",
        siteName: "Flat 4B Olympia Grande",
        workOrderValue: 420000,
        cookscapeRate: 420000,
        advance: 380000,
        balance: 40000,
        aeName: "Karthik",
        carpenterName: "Murugan V",
        carpenterPhone: "9840234567",
        siteAddress: "Pallavaram, GST Road, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 92,
        scopeOfWork: "2BHK full modular kitchen and 2 sliding wardrobes with loft",
        remarks: "Pending final touchup polish on wardrobe pelmet",
        dailyLog: "Glass shutter installation for overhead display units completed. LED sensor lights aligned."
    },
    {
        clientName: "Mr. Venkatesh Raman",
        siteName: "Penthouse 1201 Hiranandani",
        workOrderValue: 850000,
        cookscapeRate: 850000,
        advance: 750000,
        balance: 100000,
        aeName: "Balaji",
        carpenterName: "Ramesh Sharma",
        carpenterPhone: "9840345678",
        siteAddress: "Egattur, OMR, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 88,
        scopeOfWork: "Double-height living room TV unit, fluted wall panelling, walk-in closet",
        remarks: "PU lacquer coating 2nd coat applied, drying in progress",
        dailyLog: "Completed wall panelling with charcoal louvers. TV backboard cabling channels tested."
    },
    {
        clientName: "Mrs. Revathi Sundaram",
        siteName: "Plot 45 Casagrand Zenith",
        workOrderValue: 480000,
        cookscapeRate: 480000,
        advance: 430000,
        balance: 50000,
        aeName: "Prabu",
        carpenterName: "Gopi Krishnan",
        carpenterPhone: "9840456789",
        siteAddress: "Medavakkam, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 91,
        scopeOfWork: "Foyer shoe rack with seating, pooja room teakwood CNC jali partition, kitchen tall unit",
        remarks: "CNC jali backlighting fitting remaining",
        dailyLog: "Fixed teakwood pooja unit doors and brass bells. Shoe rack cushion seat base fitted."
    },
    {
        clientName: "Mr. Anandhakrishnan K",
        siteName: "Villa 18 Purva Swanlake",
        workOrderValue: 590000,
        cookscapeRate: 590000,
        advance: 520000,
        balance: 70000,
        aeName: "Senthil",
        carpenterName: "Palaniswamy M",
        carpenterPhone: "9840567890",
        siteAddress: "Kelambakkam, OMR, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 89,
        scopeOfWork: "Kids bedroom bunk bed study combo, master bedroom dresser and bedside tables",
        remarks: "Study table edge banding and wire manager pending",
        dailyLog: "Assembled bunk bed ladder and safety railing. Fixed hydraulic lift for storage under bed."
    },
    {
        clientName: "Dr. Meenakshi Sundaram",
        siteName: "Flat 802 Ceebros Boulevard",
        workOrderValue: 510000,
        cookscapeRate: 510000,
        advance: 460000,
        balance: 50000,
        aeName: "Balaji",
        carpenterName: "Velumani R",
        carpenterPhone: "9840678901",
        siteAddress: "Thuraipakkam, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 93,
        scopeOfWork: "Crockery unit with tinted glass shutters, bar counter with bottle rack, dining bench",
        remarks: "Final silicon sealant and buffing in progress",
        dailyLog: "Fixed tinted glass shelves with brass brackets. Stemware glass holders installed."
    },
    {
        clientName: "Mr. Rajagopalan S",
        siteName: "Individual Villa Radiance Empire",
        workOrderValue: 720000,
        cookscapeRate: 720000,
        advance: 640000,
        balance: 80000,
        aeName: "Karthik",
        carpenterName: "Arumugam K",
        carpenterPhone: "9840789012",
        siteAddress: "Perambur, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 90,
        scopeOfWork: "Complete ground + 1st floor woodwork, 3 bedroom wardrobes, bar counter, utility storage",
        remarks: "Wardrobe sliding track adjustment and soft close calibration",
        dailyLog: "Installed sliding wardrobe bottom rollers and soft-closing dampers. Mirror fixed on dresser."
    },
    {
        clientName: "Mrs. Shalini Vijay",
        siteName: "Villa 32 Appaswamy Platina",
        workOrderValue: 680000,
        cookscapeRate: 680000,
        advance: 600000,
        balance: 80000,
        aeName: "Vijay",
        carpenterName: "Dhanasekaran P",
        carpenterPhone: "9840890123",
        siteAddress: "Porur, Chennai",
        hubStatus: "On process-90%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 94,
        scopeOfWork: "Kitchen acrylic shutters, master walk-in wardrobe with island chest, living partitions",
        remarks: "Snag check scheduled with AE Balaji tomorrow",
        dailyLog: "Wiped down all acrylic surfaces with protective cleaner. Handed over key tags for all wardrobe locks."
    },

    // ==========================================
    // 2. STATUS: On process-50% (8 records)
    // ==========================================
    {
        clientName: "Mr. Karthikeyan B",
        siteName: "Flat 6C Brigade Xanadu",
        workOrderValue: 460000,
        cookscapeRate: 460000,
        advance: 230000,
        balance: 230000,
        aeName: "Balaji",
        carpenterName: "Selvam T",
        carpenterPhone: "9840901234",
        siteAddress: "Mogappair West, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 50,
        scopeOfWork: "Kitchen carcass installation, 3 bedroom wardrobes internal shelves, study unit",
        remarks: "Carcass installation done, laminate pressing on shutters started",
        dailyLog: "Assembled marine plywood carcass boxes for kitchen base units. Leveled and anchored to wall."
    },
    {
        clientName: "Mrs. Geetha Natarajan",
        siteName: "Villa 22 Alliance Galleria",
        workOrderValue: 580000,
        cookscapeRate: 580000,
        advance: 290000,
        balance: 290000,
        aeName: "Prabu",
        carpenterName: "Murugan V",
        carpenterPhone: "9840234567",
        siteAddress: "Pallavaram, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 52,
        scopeOfWork: "Living room wall partition, dining crockery unit, master bedroom sliding wardrobe",
        remarks: "Framework ready, awaiting edge-banding tape delivery",
        dailyLog: "Completed structural framework for partition. Fixed plywood panels with polyurethane adhesive."
    },
    {
        clientName: "Dr. Siddharth Rao",
        siteName: "Penthouse 901 TVS Emerald Green",
        workOrderValue: 790000,
        cookscapeRate: 790000,
        advance: 400000,
        balance: 390000,
        aeName: "Karthik",
        carpenterName: "Suresh Kumar",
        carpenterPhone: "9840123456",
        siteAddress: "Porur, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 48,
        scopeOfWork: "Kitchen island frame, false ceiling wooden rafters, 3 wardrobes, entertainment unit",
        remarks: "Kitchen island counter framework anchored; laminate pressing underway",
        dailyLog: "Fixed wooden ceiling rafters with concealed drop rods. Carcass carcasses for kitchen base units built."
    },
    {
        clientName: "Mr. Dinesh Babu M",
        siteName: "Flat 3A Urbanrise Revolution",
        workOrderValue: 390000,
        cookscapeRate: 390000,
        advance: 195000,
        balance: 195000,
        aeName: "Senthil",
        carpenterName: "Palaniswamy M",
        carpenterPhone: "9840567890",
        siteAddress: "Padur, OMR, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 51,
        scopeOfWork: "Compact 2BHK kitchen and 2 wardrobes with loft storage",
        remarks: "Wardrobe boxes upright and leveled; cutting shutters to size",
        dailyLog: "Erected bedroom wardrobe side panels and partitions. Installed drawer runner support battens."
    },
    {
        clientName: "Mrs. Anitha Rangarajan",
        siteName: "Villa 12 Navin's Starwood",
        workOrderValue: 620000,
        cookscapeRate: 620000,
        advance: 310000,
        balance: 310000,
        aeName: "Balaji",
        carpenterName: "Ramesh Sharma",
        carpenterPhone: "9840345678",
        siteAddress: "Vengaivasal, Medavakkam, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 49,
        scopeOfWork: "Pooja unit, crockery shelf, master & guest wardrobes, kitchen wall cabinets",
        remarks: "Kitchen wall carcasses hung; plumbing cutout work completed",
        dailyLog: "Cut sink and hob provisions on marine ply top. Mounted overhead kitchen cabinets on wall brackets."
    },
    {
        clientName: "Mr. Balachander K",
        siteName: "Plot 89 Prestige Courtyards",
        workOrderValue: 530000,
        cookscapeRate: 530000,
        advance: 265000,
        balance: 265000,
        aeName: "Vijay",
        carpenterName: "Gopi Krishnan",
        carpenterPhone: "9840456789",
        siteAddress: "Sholinganallur, OMR, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 53,
        scopeOfWork: "L-shaped modular kitchen, master bedroom walk-in closet, foyer console",
        remarks: "L-shape corner carousel box assembled; awaiting wire baskets",
        dailyLog: "Fitted corner blind unit with magic corner hardware brackets. Glued internal laminate on wardrobe shelves."
    },
    {
        clientName: "Mrs. Deepika Manoj",
        siteName: "Flat 504 Jain Antariksha",
        workOrderValue: 440000,
        cookscapeRate: 440000,
        advance: 220000,
        balance: 220000,
        aeName: "Karthik",
        carpenterName: "Velumani R",
        carpenterPhone: "9840678901",
        siteAddress: "Saligramam, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 47,
        scopeOfWork: "2 Bedroom wardrobes, sliding loft doors, kitchen cabinets, shoe cabinet",
        remarks: "Internal laminate pressing 100% complete; external veneer pending",
        dailyLog: "Pressed off-white laminate on inner shelf surfaces using manual press clamps."
    },
    {
        clientName: "Mr. Saravanan D",
        siteName: "Villa 5 Baashyaam Crown",
        workOrderValue: 820000,
        cookscapeRate: 820000,
        advance: 410000,
        balance: 410000,
        aeName: "Balaji",
        carpenterName: "Dhanasekaran P",
        carpenterPhone: "9840890123",
        siteAddress: "Koyambedu, Chennai",
        hubStatus: "On process-50%",
        assignStatus: "IN_PROGRESS",
        progressPercentage: 50,
        scopeOfWork: "Duplex villa woodwork, 4 wardrobes, kitchen with pantry unit, bar unit",
        remarks: "Pantry unit carcass assembled; tall unit pullout fittings delivered",
        dailyLog: "Installed tall pantry carcass and leveled base plinth feet. Grooving done for LED profile lights."
    },

    // ==========================================
    // 3. STATUS: Completed (8 records)
    // ==========================================
    {
        clientName: "Mr. Raghavan Narayanan",
        siteName: "Flat 7A Akshaya January",
        workOrderValue: 490000,
        cookscapeRate: 490000,
        advance: 490000,
        balance: 0,
        aeName: "Balaji",
        carpenterName: "Suresh Kumar",
        carpenterPhone: "9840123456",
        siteAddress: "Thiruporur, OMR, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Full 3BHK woodwork: modular kitchen, 3 wardrobes, pooja unit, TV console",
        remarks: "Final handover completed; client signoff certificate signed",
        dailyLog: "Final snag clearance completed. All keys tagged and handed over to AE Balaji."
    },
    {
        clientName: "Mrs. Sowmya Krishnan",
        siteName: "Villa 101 Casagrand Tudor",
        workOrderValue: 740000,
        cookscapeRate: 740000,
        advance: 740000,
        balance: 0,
        aeName: "Karthik",
        carpenterName: "Murugan V",
        carpenterPhone: "9840234567",
        siteAddress: "Mogappair, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Luxury acrylic kitchen, 3 walk-in wardrobes, bar counter, study unit",
        remarks: "Handover successful. 100% payment settled with vendor",
        dailyLog: "Client deep clean complete. Acrylic protective films removed. Customer approved handover."
    },
    {
        clientName: "Dr. Prem Kumar V",
        siteName: "Flat 12B Prestige Bella Vista",
        workOrderValue: 560000,
        cookscapeRate: 560000,
        advance: 560000,
        balance: 0,
        aeName: "Balaji",
        carpenterName: "Ramesh Sharma",
        carpenterPhone: "9840345678",
        siteAddress: "Iyyappanthangal, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Kitchen, 3 sliding wardrobes, foyer partition, vanity counter units",
        remarks: "Zero snags reported. Site closed successfully",
        dailyLog: "All hardware tension screws checked and adjusted. Site cleared of debris and sawdust."
    },
    {
        clientName: "Mr. Nagarajan T",
        siteName: "Individual House Emerald Acres",
        workOrderValue: 630000,
        cookscapeRate: 630000,
        advance: 630000,
        balance: 0,
        aeName: "Prabu",
        carpenterName: "Gopi Krishnan",
        carpenterPhone: "9840456789",
        siteAddress: "Tambaram West, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Complete interior carpentry: kitchen, wardrobes, pooja mandapam, loft doors",
        remarks: "Final completion certificate verified by Vendor Manager",
        dailyLog: "Final polish coat inspection approved by client. Full handover documented."
    },
    {
        clientName: "Mrs. Mythili Sridhar",
        siteName: "Villa 8 Appaswamy Trellis",
        workOrderValue: 670000,
        cookscapeRate: 670000,
        advance: 670000,
        balance: 0,
        aeName: "Senthil",
        carpenterName: "Palaniswamy M",
        carpenterPhone: "9840567890",
        siteAddress: "Vadapalani, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Modular kitchen, 2 sliding wardrobes, bedroom study desk, shoe cabinet",
        remarks: "Work order closed. 10% Leo Sir Rate fully processed",
        dailyLog: "Checked all soft-closing hinges and drawer push-to-open latches. Perfect function."
    },
    {
        clientName: "Mr. Chandramouli R",
        siteName: "Flat 903 Godrej Palm Grove",
        workOrderValue: 480000,
        cookscapeRate: 480000,
        advance: 480000,
        balance: 0,
        aeName: "Vijay",
        carpenterName: "Velumani R",
        carpenterPhone: "9840678901",
        siteAddress: "Poonamallee, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "2BHK full woodwork: kitchen, wardrobes, TV unit, balcony storage bench",
        remarks: "Completed on schedule ahead of target handover date",
        dailyLog: "Final handover inspection signed by owner Mr. Chandramouli."
    },
    {
        clientName: "Dr. Jayashree Ramanathan",
        siteName: "Villa 14 VGN Fairmont",
        workOrderValue: 810000,
        cookscapeRate: 810000,
        advance: 810000,
        balance: 0,
        aeName: "Balaji",
        carpenterName: "Arumugam K",
        carpenterPhone: "9840789012",
        siteAddress: "Guindy, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Luxury teak veneer wardrobes, PU painted kitchen shutters, prayer unit",
        remarks: "Handover ceremony conducted; photos archived in system",
        dailyLog: "Veneer buffing complete. Snag list items signed off 100%."
    },
    {
        clientName: "Mr. Elangovan P",
        siteName: "Flat 304 Sobha Serene",
        workOrderValue: 520000,
        cookscapeRate: 520000,
        advance: 520000,
        balance: 0,
        aeName: "Karthik",
        carpenterName: "Dhanasekaran P",
        carpenterPhone: "9840890123",
        siteAddress: "Porur, Chennai",
        hubStatus: "Completed",
        assignStatus: "COMPLETED",
        progressPercentage: 100,
        scopeOfWork: "Kitchen, wardrobes, dining partition with glass inserts, crockery unit",
        remarks: "All payments and accounts cleared",
        dailyLog: "Handed over project handover packet with hardware warranty booklets."
    },

    // ==========================================
    // 4. STATUS: Pending (8 records)
    // ==========================================
    {
        clientName: "Mr. Vigneshwaran S",
        siteName: "Flat 10B Casagrand First City",
        workOrderValue: 470000,
        cookscapeRate: 470000,
        advance: 50000,
        balance: 420000,
        aeName: "Balaji",
        carpenterName: "Suresh Kumar",
        carpenterPhone: "9840123456",
        siteAddress: "Perumbakkam, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 5,
        scopeOfWork: "Complete 3BHK interior woodwork: kitchen, 3 wardrobes, shoe unit",
        remarks: "Initial advance paid; plywood delivery expected on Monday",
        dailyLog: "Site measurements cross-checked with 2D CAD production drawings. Discrepancies resolved."
    },
    {
        clientName: "Mrs. Pavithra Sundar",
        siteName: "Villa 33 Alliance Orchid Springs",
        workOrderValue: 610000,
        cookscapeRate: 610000,
        advance: 60000,
        balance: 550000,
        aeName: "Karthik",
        carpenterName: "Murugan V",
        carpenterPhone: "9840234567",
        siteAddress: "Korattur, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 0,
        scopeOfWork: "Kitchen, walk-in closet, kids room wardrobes, TV back wall",
        remarks: "Carpenter assigned; awaiting client color confirmation on laminate",
        dailyLog: "Carpenter briefed on project scope and timelines. Awaiting tile work completion."
    },
    {
        clientName: "Mr. Senthil Nathan G",
        siteName: "Flat 202 Urbanrise On Cloud 33",
        workOrderValue: 380000,
        cookscapeRate: 380000,
        advance: 40000,
        balance: 340000,
        aeName: "Prabu",
        carpenterName: "Ramesh Sharma",
        carpenterPhone: "9840345678",
        siteAddress: "Tambaram, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 8,
        scopeOfWork: "2BHK interior package: modular kitchen, 2 wardrobes, loft frames",
        remarks: "Cutting list prepared; raw plywood shifting in progress",
        dailyLog: "Delivered 28 sheets of marine ply to site. Material stacked in living area."
    },
    {
        clientName: "Dr. Gayathri Ramesh",
        siteName: "Penthouse 1402 Appaswamy Clover",
        workOrderValue: 880000,
        cookscapeRate: 880000,
        advance: 100000,
        balance: 780000,
        aeName: "Balaji",
        carpenterName: "Gopi Krishnan",
        carpenterPhone: "9840456789",
        siteAddress: "Kotturpuram, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 5,
        scopeOfWork: "Premium veneer wardrobes, acrylic kitchen with quartz counter, bar lounge",
        remarks: "Carpenter team allocated; 3D designs approved by client",
        dailyLog: "Marked electrical cutouts and plumbing centerlines on kitchen walls."
    },
    {
        clientName: "Mr. Hariprasad V",
        siteName: "Flat 5C Brigade Bonito",
        workOrderValue: 450000,
        cookscapeRate: 450000,
        advance: 50000,
        balance: 400000,
        aeName: "Senthil",
        carpenterName: "Palaniswamy M",
        carpenterPhone: "9840567890",
        siteAddress: "St. Thomas Mount, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 0,
        scopeOfWork: "Full kitchen woodwork and 2 bedroom wardrobes with loft",
        remarks: "Carpenter mobilization in progress; start date scheduled for next week",
        dailyLog: "Initial site visit with AE Senthil completed. Key collected from security."
    },
    {
        clientName: "Mrs. Usha Nandhini",
        siteName: "Villa 17 Radiance The Pride",
        workOrderValue: 640000,
        cookscapeRate: 640000,
        advance: 70000,
        balance: 570000,
        aeName: "Vijay",
        carpenterName: "Velumani R",
        carpenterPhone: "9840678901",
        siteAddress: "Pallavaram, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 10,
        scopeOfWork: "Kitchen, master wardrobe with mirror dresser, guest room wardrobes",
        remarks: "Base frame layout marked on floor; cutting work starts tomorrow",
        dailyLog: "Completed floor protection paper laying across all work areas."
    },
    {
        clientName: "Mr. Manikandan K",
        siteName: "Flat 801 Jain Inseli Park",
        workOrderValue: 430000,
        cookscapeRate: 430000,
        advance: 45000,
        balance: 385000,
        aeName: "Balaji",
        carpenterName: "Arumugam K",
        carpenterPhone: "9840789012",
        siteAddress: "Padur, OMR, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 0,
        scopeOfWork: "Kitchen, 2 sliding wardrobes, entrance foyer shoe cabinet",
        remarks: "Client loan disbursement approved; advance processed",
        dailyLog: "Carpenter allocation confirmed. Tool kit and portable table saw moved to site."
    },
    {
        clientName: "Mrs. Bhuvaneshwari M",
        siteName: "Villa 9 Casagrand Supremus",
        workOrderValue: 710000,
        cookscapeRate: 710000,
        advance: 80000,
        balance: 630000,
        aeName: "Karthik",
        carpenterName: "Dhanasekaran P",
        carpenterPhone: "9840890123",
        siteAddress: "Thalambur, OMR, Chennai",
        hubStatus: "Pending",
        assignStatus: "ASSIGNED",
        progressPercentage: 5,
        scopeOfWork: "4BHK complete woodwork, kitchen pantry, pooja mandapam",
        remarks: "Drawings handed over to carpenter team; site kickoff initiated",
        dailyLog: "Checked false ceiling levels against wardrobe top heights. Noted 2-inch clearance."
    },

    // ==========================================
    // 5. STATUS: Hold (8 records)
    // ==========================================
    {
        clientName: "Mr. Ashok Sundararajan",
        siteName: "Villa 55 Prestige Silver Oak",
        workOrderValue: 760000,
        cookscapeRate: 760000,
        advance: 300000,
        balance: 460000,
        aeName: "Balaji",
        carpenterName: "Suresh Kumar",
        carpenterPhone: "9840123456",
        siteAddress: "Alwarpet, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 35,
        scopeOfWork: "Living room wall panelling, dining display, master walk-in wardrobe",
        remarks: "On Hold: Client requested layout redesign for living wall panelling",
        dailyLog: "Work paused as per client email. Awaiting revised CAD drawings from design team."
    },
    {
        clientName: "Mrs. Hema Malini K",
        siteName: "Flat 4A Olympia Panache",
        workOrderValue: 530000,
        cookscapeRate: 530000,
        advance: 200000,
        balance: 330000,
        aeName: "Karthik",
        carpenterName: "Murugan V",
        carpenterPhone: "9840234567",
        siteAddress: "Navalur, OMR, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 30,
        scopeOfWork: "Kitchen cabinets, 2 bedroom wardrobes, utility storage",
        remarks: "On Hold: Civil work seepage issue identified in kitchen plumbing shaft",
        dailyLog: "Builder attending to external pipe leakage. Woodwork paused to prevent ply dampness."
    },
    {
        clientName: "Dr. Ravindranathan P",
        siteName: "Villa 19 Casagrand Boulevard",
        workOrderValue: 690000,
        cookscapeRate: 690000,
        advance: 280000,
        balance: 410000,
        aeName: "Balaji",
        carpenterName: "Ramesh Sharma",
        carpenterPhone: "9840345678",
        siteAddress: "Hennur Road, Bengaluru",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 40,
        scopeOfWork: "3 Bedroom wardrobes, modular kitchen, pooja unit",
        remarks: "On Hold: Client travelling abroad; color approval pending for bedroom 2",
        dailyLog: "Carcasses completed and covered with dust sheets. Resuming after client returns on 10th."
    },
    {
        clientName: "Mr. Gopinath S",
        siteName: "Flat 702 Hiranandani Amalfi",
        workOrderValue: 490000,
        cookscapeRate: 490000,
        advance: 180000,
        balance: 310000,
        aeName: "Prabu",
        carpenterName: "Gopi Krishnan",
        carpenterPhone: "9840456789",
        siteAddress: "Egattur, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 25,
        scopeOfWork: "Kitchen, 2 sliding wardrobes with mirrors, study table",
        remarks: "On Hold: Waiting for Italian marble floor polishing to finish",
        dailyLog: "Floor polishing machine operation in progress. Work paused to protect plywood from slurry."
    },
    {
        clientName: "Mrs. Sujatha Venkat",
        siteName: "Villa 4 Navin's Whiteberry",
        workOrderValue: 620000,
        cookscapeRate: 620000,
        advance: 250000,
        balance: 370000,
        aeName: "Senthil",
        carpenterName: "Palaniswamy M",
        carpenterPhone: "9840567890",
        siteAddress: "Mambakkam, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 35,
        scopeOfWork: "Kitchen acrylic shutters, master bedroom dresser, foyer shoe rack",
        remarks: "On Hold: Electrical rewire requested by client for kitchen chimney ducting",
        dailyLog: "Electrician shifting 16A power point. Carpenter paused for 2 days."
    },
    {
        clientName: "Mr. Thirunavukkarasu M",
        siteName: "Flat 3B Purva Windermere",
        workOrderValue: 440000,
        cookscapeRate: 440000,
        advance: 150000,
        balance: 290000,
        aeName: "Vijay",
        carpenterName: "Velumani R",
        carpenterPhone: "9840678901",
        siteAddress: "Pallikaranai, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 20,
        scopeOfWork: "2BHK woodwork: kitchen base units, 2 wardrobes, loft boxes",
        remarks: "On Hold: Awaiting imported Häfele soft close tandem boxes shipment",
        dailyLog: "Hardware supplier delayed shipment. Carcass framing ready, awaiting runner fittings."
    },
    {
        clientName: "Dr. Shoba Rajagopal",
        siteName: "Villa 12 Radiance Mercury",
        workOrderValue: 780000,
        cookscapeRate: 780000,
        advance: 320000,
        balance: 460000,
        aeName: "Balaji",
        carpenterName: "Arumugam K",
        carpenterPhone: "9840789012",
        siteAddress: "Perumbakkam, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 45,
        scopeOfWork: "Complete luxury woodwork: kitchen with island, 3 wardrobes, vanity units",
        remarks: "On Hold: Client revising granite countertop to quartz surface",
        dailyLog: "Sink cutout dimensions on hold pending quartz fabricator template delivery."
    },
    {
        clientName: "Mr. Kameshwaran D",
        siteName: "Flat 501 Casagrand Athens",
        workOrderValue: 510000,
        cookscapeRate: 510000,
        advance: 190000,
        balance: 320000,
        aeName: "Karthik",
        carpenterName: "Dhanasekaran P",
        carpenterPhone: "9840890123",
        siteAddress: "Mogappair, Chennai",
        hubStatus: "Hold",
        assignStatus: "ON_HOLD",
        progressPercentage: 30,
        scopeOfWork: "Kitchen, 2 sliding wardrobes, living room partition screen",
        remarks: "On Hold: AC piping concealed ducting work underway by HVAC contractor",
        dailyLog: "Living room ceiling AC cassette installation in progress. Woodwork paused."
    }
];

async function seedCarpenterData(userId = 1, userName = 'Vendor Manager') {
    console.log(`Starting to seed ${SAMPLE_PROJECTS_DATA.length} projects (8 per status)...`);

    // Ensure database tables exist
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "CarpenterRecord" (
            "id" SERIAL PRIMARY KEY,
            "aeName" TEXT,
            "clientName" TEXT,
            "siteName" TEXT,
            "carpenterName" TEXT,
            "workOrderValue" DOUBLE PRECISION,
            "leoSirRate" DOUBLE PRECISION,
            "cookscapeRate" DOUBLE PRECISION,
            "advance" DOUBLE PRECISION,
            "balance" DOUBLE PRECISION,
            "remarks" TEXT,
            "status" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "CarpenterSiteAssignment" (
            "id" SERIAL PRIMARY KEY,
            "siteName" TEXT NOT NULL,
            "clientName" TEXT,
            "aeName" TEXT,
            "siteAddress" TEXT,
            "carpenterName" TEXT NOT NULL,
            "carpenterPhone" TEXT,
            "assignedById" INTEGER,
            "assignedByName" TEXT,
            "startDate" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
            "targetDate" TIMESTAMP(3),
            "scopeOfWork" TEXT,
            "progressPercentage" INTEGER NOT NULL DEFAULT 0,
            "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
            "remarks" TEXT,
            "carpenterRecordId" INTEGER,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "DailyWorkLog" (
            "id" SERIAL PRIMARY KEY,
            "assignmentId" INTEGER NOT NULL,
            "logDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "workDoneText" TEXT NOT NULL,
            "progressPercentage" INTEGER NOT NULL DEFAULT 0,
            "carpentersCount" INTEGER NOT NULL DEFAULT 1,
            "hoursWorked" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
            "blockersOrIssues" TEXT,
            "createdById" INTEGER,
            "createdByName" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `);

    let seededCount = 0;

    for (const item of SAMPLE_PROJECTS_DATA) {
        const leoSirRate = item.workOrderValue * 0.10;

        // 1. Create or update CarpenterRecord in Hub
        const hubRecord = await prisma.carpenterRecord.create({
            data: {
                aeName: item.aeName,
                clientName: item.clientName,
                siteName: item.siteName,
                carpenterName: item.carpenterName,
                workOrderValue: item.workOrderValue,
                leoSirRate: leoSirRate,
                cookscapeRate: item.cookscapeRate,
                advance: item.advance,
                balance: item.balance,
                status: item.hubStatus,
                remarks: item.remarks
            }
        });

        // 2. Create CarpenterSiteAssignment in Assign Site
        const insertedAssign = await prisma.$queryRawUnsafe(`
            INSERT INTO "CarpenterSiteAssignment" (
                "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                "progressPercentage", "status", "remarks", "carpenterRecordId", "createdAt", "updatedAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW() - INTERVAL '15 days', NOW() + INTERVAL '20 days', $9, $10, $11, $12, $13, NOW(), NOW())
            RETURNING id;
        `,
            item.siteName,
            item.clientName,
            item.aeName,
            item.siteAddress,
            item.carpenterName,
            item.carpenterPhone,
            userId,
            userName,
            item.scopeOfWork,
            item.progressPercentage,
            item.assignStatus,
            item.remarks,
            hubRecord.id
        );

        const assignmentId = insertedAssign[0]?.id;

        // 3. Add an initial DailyWorkLog if assignment was created
        if (assignmentId && item.dailyLog) {
            await prisma.$queryRawUnsafe(`
                INSERT INTO "DailyWorkLog" (
                    "assignmentId", "logDate", "workDoneText", "progressPercentage",
                    "carpentersCount", "hoursWorked", "blockersOrIssues", "createdById", "createdByName", "createdAt", "updatedAt"
                )
                VALUES ($1, NOW() - INTERVAL '1 day', $2, $3, 2, 8.0, $4, $5, $6, NOW(), NOW());
            `,
                assignmentId,
                item.dailyLog,
                item.progressPercentage,
                item.hubStatus === 'Hold' ? item.remarks : null,
                userId,
                userName
            );
        }

        seededCount++;
    }

    console.log(`✅ Successfully seeded ${seededCount} projects (8 per status) across Carpenter Hub and Assign Site!`);
    return seededCount;
}

if (require.main === module) {
    seedCarpenterData()
        .then(() => {
            console.log('Seeding script completed successfully.');
            process.exit(0);
        })
        .catch(err => {
            console.error('Seeding script error:', err);
            process.exit(1);
        });
}

module.exports = { seedCarpenterData, SAMPLE_PROJECTS_DATA };
