import random
import math
from database import get_all_students, get_all_classrooms, save_seating_arrangements

def calculate_cheating_risk_score(student, neighbors):
    """
    Calculates the cheating risk score for a single student based on their neighbors' subjects.
    - Orthogonal same-subject neighbor (Left, Right, Front, Back): +25% risk.
    - Diagonal same-subject neighbor: +10% risk.
    - Maximum cap is 100%.
    """
    risk = 0.0
    for relative_pos, neighbor in neighbors.items():
        if neighbor and neighbor['subject'] == student['subject']:
            if relative_pos in ['left', 'right', 'front', 'back']:
                risk += 25.0
            else:  # diagonal
                risk += 10.0
    return min(risk, 100.0)

def get_neighbors_map(grid, r, c, max_rows, max_cols):
    """
    Retrieves the occupant students in adjacent and diagonal seats around (r, c)
    in the active room grid representation.
    """
    neighbors = {}
    directions = {
        'front': (-1, 0), 'back': (1, 0), 'left': (0, -1), 'right': (0, 1),
        'diag_fl': (-1, -1), 'diag_fr': (-1, 1), 'diag_bl': (1, -1), 'diag_br': (1, 1)
    }
    
    for name, (dr, dc) in directions.items():
        nr, nc = r + dr, c + dc
        if 0 <= nr < max_rows and 0 <= nc < max_cols:
            neighbors[name] = grid[nr][nc]
        else:
            neighbors[name] = None
    return neighbors

def evaluate_candidate_penalty(candidate, neighbors):
    """
    Heuristic scoring function. Evaluates the placement penalty for a candidate student.
    A lower penalty score indicates a more optimized seating placement.
    
    Hard and Soft Constraints:
    - Same subject adjacent (Left, Right, Front, Back): +50 points penalty.
    - Same subject diagonal: +20 points penalty.
    - Same branch adjacent (even if different subject): +5 points penalty (minimizes classmate collaboration).
    """
    penalty = 0
    for direction, neighbor in neighbors.items():
        if neighbor:
            # Check subject similarity (Primary anti-cheating constraint)
            if neighbor['subject'] == candidate['subject']:
                if direction in ['left', 'right', 'front', 'back']:
                    penalty += 50
                else:  # diagonal
                    penalty += 20
            
            # Check branch similarity (Secondary cohort distribution constraint)
            if neighbor['branch'] == candidate['branch']:
                if direction in ['left', 'right', 'front', 'back']:
                    penalty += 5
    return penalty

def generate_seating_csp(randomize=False):
    """
    Core AI Seating Engine.
    Combines:
    1. CSP (Constraint Satisfaction Problem) representation.
    2. Heuristic scoring (evaluating adjacency penalty).
    3. Greedy Allocation (filling seats room by room, row by row).
    4. Reshuffling option (adds random perturbation to search domain).
    """
    # 1. Fetch active data
    all_students = get_all_students()
    # Filter out absent students
    students = [s for s in all_students if s['is_absent'] == 0]
    classrooms = get_all_classrooms()
    
    if not students:
        return False, "Error: No active students in the database.", []
        
    if not classrooms:
        return False, "Error: No classrooms configured in the system.", []
        
    total_seats = sum(c['capacity'] for c in classrooms)
    if len(students) > total_seats:
        return False, f"Error: Insufficient capacity. Seating {len(students)} students requires {len(students)} seats, but only {total_seats} are available across all classrooms.", []

    # 2. Pre-process/interleave students to distribute branches & subjects
    # Group students by subject first to understand population density (Most Constrained Value heuristics)
    subject_map = {}
    for s in students:
        sub = s['subject']
        if sub not in subject_map:
            subject_map[sub] = []
        subject_map[sub].append(s)
        
    # Sort subjects by size descending (heavier subjects placed with higher priority)
    sorted_subjects = sorted(subject_map.keys(), key=lambda k: len(subject_map[k]), reverse=True)
    
    # Interleave students using a round-robin queue style
    interleaved_pool = []
    # Clone subject pools
    temp_pools = {sub: list(subject_map[sub]) for sub in sorted_subjects}
    
    # If randomize/reshuffling is requested, shuffle the individual subject list before interleaving
    if randomize:
        for sub in temp_pools:
            random.shuffle(temp_pools[sub])
            
    while any(len(temp_pools[sub]) > 0 for sub in sorted_subjects):
        for sub in sorted_subjects:
            if temp_pools[sub]:
                # Pull the student from this subject pool
                interleaved_pool.append(temp_pools[sub].pop(0))
                
    # 3. Seating Allocation Procedure
    final_arrangements = []
    student_index = 0
    total_students_count = len(students)
    
    # To keep track of assignments in visual grids for each classroom
    # grids[classroom_id] = 2D list [rows][cols] containing student dicts or None
    grids = {}
    for room in classrooms:
        grids[room['id']] = [[None for _ in range(room['cols'])] for _ in range(room['rows'])]

    # Track how many students are assigned
    assigned_count = 0
    
    # Iterate through classrooms to fill seats
    for room in classrooms:
        r_id = room['id']
        rows = room['rows']
        cols = room['cols']
        
        # Let's allocate seat-by-seat
        for r in range(rows):
            for c in range(cols):
                if assigned_count >= total_students_count:
                    break # All active students seated!
                
                # Retrieve the surrounding seated students
                neighbors = get_neighbors_map(grids[r_id], r, c, rows, cols)
                
                # CSP Variable: seat (r_id, r, c).
                # Domain: remaining students in interleaved_pool.
                # Heuristic: Find candidate in our pool that has the LOWEST penalty score.
                best_candidate_idx = -1
                best_penalty = float('inf')
                
                # Lookahead size: search a window of candidates in the pool to find the optimal fit.
                # A window of 15-20 candidates gives excellent balancing without slow execution.
                search_window_size = min(20, len(interleaved_pool))
                
                for idx in range(search_window_size):
                    candidate = interleaved_pool[idx]
                    penalty = evaluate_candidate_penalty(candidate, neighbors)
                    
                    # If we find a perfect 0 penalty, we can favor it.
                    # Or keep searching for the absolute minimum.
                    if penalty < best_penalty:
                        best_penalty = penalty
                        best_candidate_idx = idx
                        
                    # Break early on perfect fit if not randomizing, to speed up
                    if penalty == 0 and not randomize:
                        break
                
                # If no perfect candidate but we have students remaining, we pick the best matching one.
                # If all choices are penalized, we take the one with the least conflict.
                if best_candidate_idx != -1:
                    chosen_student = interleaved_pool.pop(best_candidate_idx)
                else:
                    # Fallback to the first available student in pool
                    chosen_student = interleaved_pool.pop(0)
                
                # Assign student to grid
                grids[r_id][r][c] = chosen_student
                
                # Log the arrangement
                final_arrangements.append({
                    'classroom_id': r_id,
                    'student_id': chosen_student['id'],
                    'row_idx': r,
                    'col_idx': c
                })
                
                assigned_count += 1
                
            if assigned_count >= total_students_count:
                break
                
    # 4. Save results to Database
    save_seating_arrangements(final_arrangements)
    
    # 5. Calculate statistics and return
    # Calculate cheating risk score for every assigned seat
    detailed_arrangements = []
    total_risk = 0.0
    
    for arr in final_arrangements:
        r_id = arr['classroom_id']
        r = arr['row_idx']
        c = arr['col_idx']
        student = grids[r_id][r][c]
        
        # Get details of the classroom
        room_name = next(room['name'] for room in classrooms if room['id'] == r_id)
        
        # Compute neighbors
        neighbors = get_neighbors_map(grids[r_id], r, c, len(grids[r_id]), len(grids[r_id][0]))
        
        # Risk score for this seat
        seat_risk = calculate_cheating_risk_score(student, neighbors)
        total_risk += seat_risk
        
        detailed_arrangements.append({
            'classroom_id': r_id,
            'classroom_name': room_name,
            'student_id': student['id'],
            'student_name': student['name'],
            'roll_no': student['roll_no'],
            'branch': student['branch'],
            'subject': student['subject'],
            'semester': student['semester'],
            'row_idx': r,
            'col_idx': c,
            'cheating_risk': seat_risk
        })
        
    avg_risk = total_risk / len(final_arrangements) if final_arrangements else 0.0
    
    stats = {
        'total_seated': len(final_arrangements),
        'unassigned_count': len(interleaved_pool),
        'seating_efficiency_pct': round((len(final_arrangements) / total_seats) * 100, 1) if total_seats > 0 else 0,
        'average_cheating_risk_pct': round(avg_risk, 1)
    }
    
    return True, "Seating generated successfully.", detailed_arrangements, stats
