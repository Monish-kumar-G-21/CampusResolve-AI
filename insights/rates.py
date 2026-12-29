"""Empirical weekly rates from 30 days of distinct cases."""
def estimates(rows):
    return sorted([dict(category=r["category"], total=r["total"],
                        weekly=round(r["total"]*7/30, 1),
                        inspect=r["total"]>=3)
                   for r in rows],key=lambda x:-x["total"])
